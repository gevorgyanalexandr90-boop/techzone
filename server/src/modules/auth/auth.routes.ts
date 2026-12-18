import bcrypt from 'bcryptjs';
import { Router, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../../config/env';
import { prisma } from '../../lib/prisma';
import { AUTH_COOKIE, requireAuth, signToken } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError, asyncHandler } from '../../utils/http';
import { publicUserSelect } from '../../utils/serialize';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === 'production' ? 20 : 200,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again in a few minutes.' },
});

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[0-9]/, 'Password must contain a number');

const registerSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(50),
  lastName: z.string().trim().min(1, 'Last name is required').max(50),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: passwordSchema,
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

function setAuthCookie(res: Response, token: string) {
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

router.post(
  '/register',
  authLimiter,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { firstName, lastName, email, password } = req.body as z.infer<typeof registerSchema>;
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) throw AppError.conflict('An account with this email already exists');

    const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
    const user = await prisma.user.create({
      data: { firstName, lastName, email, passwordHash },
      select: publicUserSelect,
    });
    const token = signToken({ id: user.id, email: user.email, role: user.role });
    setAuthCookie(res, token);
    res.status(201).json({ success: true, data: { user, token } });
  }),
);

router.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const record = await prisma.user.findUnique({ where: { email } });
    // Same error for unknown email and wrong password to prevent account enumeration.
    const valid = record ? await bcrypt.compare(password, record.passwordHash) : false;
    if (!record || !valid) throw AppError.unauthorized('Invalid email or password');
    if (!record.isActive) throw AppError.forbidden('This account has been deactivated. Contact support.');

    const token = signToken({ id: record.id, email: record.email, role: record.role });
    setAuthCookie(res, token);
    const user = await prisma.user.findUnique({ where: { id: record.id }, select: publicUserSelect });
    res.json({ success: true, data: { user, token } });
  }),
);

router.post('/logout', (_req, res) => {
  res.clearCookie(AUTH_COOKIE, { path: '/' });
  res.json({ success: true, message: 'Signed out' });
});

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: publicUserSelect });
    if (!user) throw AppError.notFound('User not found');
    res.json({ success: true, data: user });
  }),
);

export default router;
