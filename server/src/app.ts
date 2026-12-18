import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { prisma } from './lib/prisma';
import { errorHandler, notFound } from './middleware/error';
import { isServerless, uploadRoot } from './middleware/upload';
import adminRoutes from './modules/admin/admin.routes';
import authRoutes from './modules/auth/auth.routes';
import brandRoutes from './modules/catalog/brands.routes';
import categoryRoutes from './modules/catalog/categories.routes';
import productRoutes from './modules/catalog/products.routes';
import reviewRoutes from './modules/catalog/reviews.routes';
import cartRoutes from './modules/shop/cart.routes';
import orderRoutes from './modules/shop/orders.routes';
import { storeConfig } from './modules/shop/pricing';
import wishlistRoutes from './modules/shop/wishlist.routes';
import userRoutes from './modules/users/users.routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow the SPA to load /uploads images
    }),
  );
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || env.clientOrigins.includes(origin)) return cb(null, true);
        cb(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  if (env.NODE_ENV !== 'test') app.use(morgan(env.isProd ? 'combined' : 'dev'));

  app.use(
    '/api',
    rateLimit({
      windowMs: 60 * 1000,
      limit: env.isProd ? 300 : 5000,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { success: false, message: 'Too many requests, slow down a little.' },
    }),
  );

  if (!isServerless) app.use('/uploads', express.static(uploadRoot, { maxAge: '7d', fallthrough: false }));

  app.get('/', (_req, res) => res.json({ success: true, name: 'TECHZONE API', docs: '/api/health' }));

  app.get('/api/health', async (_req, res) => {
    let db = 'up';
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      db = 'down';
    }
    res.status(db === 'up' ? 200 : 503).json({ success: db === 'up', status: 'ok', db, time: new Date().toISOString() });
  });
  app.get('/api/config', (_req, res) => res.json({ success: true, data: storeConfig() }));

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/brands', brandRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
