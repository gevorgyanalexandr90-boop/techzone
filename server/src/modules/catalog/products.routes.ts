import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { optionalAuth, requireAdmin, requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError, asyncHandler, slugify } from '../../utils/http';
import { serializeProduct } from '../../utils/serialize';
import {
  buildProductOrder,
  buildProductWhere,
  productListInclude,
  productQuerySchema,
  refreshProductRating,
  type ProductQuery,
} from './products.service';

const router = Router();

// ---------- Validation ----------
const colorSchema = z.object({
  name: z.string().trim().min(1).max(40),
  hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a hex value like #1a2b3c'),
});
const storageSchema = z.object({
  label: z.string().trim().min(1).max(20),
  priceDelta: z.coerce.number().min(0).max(10000).default(0),
});

export const productSchema = z
  .object({
    name: z.string().trim().min(2, 'Name is required').max(150),
    sku: z.string().trim().min(2, 'SKU is required').max(40).toUpperCase(),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
    shortDesc: z.string().trim().max(200).optional().nullable(),
    price: z.coerce.number().positive('Price must be greater than 0').max(1_000_000),
    compareAtPrice: z.coerce.number().positive().max(1_000_000).optional().nullable(),
    stock: z.coerce.number().int().min(0).max(1_000_000),
    lowStockAlert: z.coerce.number().int().min(0).max(10_000).default(5),
    images: z.array(z.string().trim().min(1).max(1000)).min(1, 'Add at least one image').max(8),
    colors: z.array(colorSchema).max(12).default([]),
    storageOptions: z.array(storageSchema).max(8).default([]),
    specs: z.record(z.string().trim().min(1).max(60), z.string().trim().max(300)).default({}),
    isFeatured: z.boolean().default(false),
    isActive: z.boolean().default(true),
    categoryId: z.string().min(1, 'Category is required'),
    brandId: z.string().min(1, 'Brand is required'),
  })
  .refine((d) => !d.compareAtPrice || d.compareAtPrice > d.price, {
    message: 'Compare-at price must be higher than the price',
    path: ['compareAtPrice'],
  });

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Rating is required').max(5),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(100),
  comment: z.string().trim().min(10, 'Review must be at least 10 characters').max(2000),
});

async function uniqueSlug(name: string, excludeId?: string) {
  const base = slugify(name) || 'product';
  let slug = base;
  for (let i = 2; ; i++) {
    const clash = await prisma.product.findFirst({ where: { slug, ...(excludeId ? { NOT: { id: excludeId } } : {}) } });
    if (!clash) return slug;
    slug = `${base}-${i}`;
  }
}

// ---------- Public ----------
router.get(
  '/',
  optionalAuth,
  validate(productQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const q = req.query as unknown as ProductQuery;
    const where = buildProductWhere(q, req.user?.role === 'ADMIN');
    const [total, items, priceAgg] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: productListInclude,
        orderBy: buildProductOrder(q.sort),
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      prisma.product.aggregate({ where: { isActive: true }, _min: { price: true }, _max: { price: true } }),
    ]);
    res.json({
      success: true,
      data: items.map(serializeProduct),
      meta: {
        total,
        page: q.page,
        limit: q.limit,
        totalPages: Math.max(1, Math.ceil(total / q.limit)),
        priceRange: { min: Number(priceAgg._min.price ?? 0), max: Number(priceAgg._max.price ?? 0) },
      },
    });
  }),
);

/** Lightweight typeahead for the header search. */
router.get(
  '/suggest',
  asyncHandler(async (req, res) => {
    const term = String(req.query.q ?? '').trim().slice(0, 60);
    if (term.length < 2) return res.json({ success: true, data: [] });
    const items = await prisma.product.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: term, mode: 'insensitive' } },
          { brand: { name: { contains: term, mode: 'insensitive' } } },
          { category: { name: { contains: term, mode: 'insensitive' } } },
        ],
      },
      select: { id: true, name: true, slug: true, price: true, compareAtPrice: true, images: true, category: { select: { name: true } } },
      orderBy: { soldCount: 'desc' },
      take: 6,
    });
    res.json({ success: true, data: items.map(serializeProduct) });
  }),
);

router.get(
  '/:slug',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findUnique({
      where: { slug: req.params.slug },
      include: productListInclude,
    });
    if (!product || (!product.isActive && req.user?.role !== 'ADMIN')) throw AppError.notFound('Product not found');

    const related = await prisma.product.findMany({
      where: { isActive: true, categoryId: product.categoryId, NOT: { id: product.id } },
      include: productListInclude,
      orderBy: [{ soldCount: 'desc' }],
      take: 8,
    });

    let inWishlist = false;
    if (req.user) {
      inWishlist = !!(await prisma.wishlistItem.findUnique({
        where: { userId_productId: { userId: req.user.id, productId: product.id } },
      }));
    }

    res.json({
      success: true,
      data: { ...serializeProduct(product), inWishlist, related: related.map(serializeProduct) },
    });
  }),
);

// ---------- Reviews ----------
router.get(
  '/:id/reviews',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const where = { productId: req.params.id };
    const [total, reviews, dist] = await Promise.all([
      prisma.review.count({ where }),
      prisma.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { user: { select: { firstName: true, lastName: true, avatarUrl: true } } },
      }),
      prisma.review.groupBy({ by: ['rating'], where, _count: true }),
    ]);
    const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const d of dist) distribution[d.rating] = d._count;
    res.json({
      success: true,
      data: reviews.map((r) => ({
        ...r,
        user: { name: `${r.user.firstName} ${r.user.lastName.charAt(0)}.`, avatarUrl: r.user.avatarUrl },
      })),
      meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)), distribution },
    });
  }),
);

router.post(
  '/:id/reviews',
  requireAuth,
  validate(reviewSchema),
  asyncHandler(async (req, res) => {
    const productId = req.params.id;
    const userId = req.user!.id;
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw AppError.notFound('Product not found');

    const existing = await prisma.review.findUnique({ where: { userId_productId: { userId, productId } } });
    if (existing) throw AppError.conflict('You have already reviewed this product');

    const purchased = await prisma.orderItem.findFirst({
      where: { productId, order: { userId, status: { not: 'CANCELLED' } } },
    });

    const review = await prisma.$transaction(async (tx) => {
      const r = await tx.review.create({
        data: { ...(req.body as z.infer<typeof reviewSchema>), productId, userId, verified: !!purchased },
      });
      await refreshProductRating(productId, tx);
      return r;
    });
    res.status(201).json({ success: true, data: review });
  }),
);

// ---------- Admin ----------
router.post(
  '/',
  ...requireAdmin,
  validate(productSchema),
  asyncHandler(async (req, res) => {
    const data = req.body as z.infer<typeof productSchema>;
    const product = await prisma.$transaction(async (tx) => {
      const p = await tx.product.create({ data: { ...data, slug: await uniqueSlug(data.name) } });
      if (data.stock > 0) {
        await tx.stockMovement.create({ data: { productId: p.id, change: data.stock, reason: 'Initial stock' } });
      }
      return p;
    });
    res.status(201).json({ success: true, data: serializeProduct(product) });
  }),
);

router.put(
  '/:id',
  ...requireAdmin,
  validate(productSchema),
  asyncHandler(async (req, res) => {
    const data = req.body as z.infer<typeof productSchema>;
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) throw AppError.notFound('Product not found');
    const product = await prisma.$transaction(async (tx) => {
      const p = await tx.product.update({
        where: { id: existing.id },
        data: { ...data, slug: existing.name === data.name ? existing.slug : await uniqueSlug(data.name, existing.id) },
      });
      const diff = data.stock - existing.stock;
      if (diff !== 0) {
        await tx.stockMovement.create({ data: { productId: p.id, change: diff, reason: 'Manual edit (product form)' } });
      }
      return p;
    });
    res.json({ success: true, data: serializeProduct(product) });
  }),
);

router.patch(
  '/:id/status',
  ...requireAdmin,
  validate(z.object({ isActive: z.boolean().optional(), isFeatured: z.boolean().optional() })),
  asyncHandler(async (req, res) => {
    const product = await prisma.product.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: serializeProduct(product) });
  }),
);

router.delete(
  '/:id',
  ...requireAdmin,
  asyncHandler(async (req, res) => {
    const ordered = await prisma.orderItem.count({ where: { productId: req.params.id } });
    if (ordered > 0) {
      // Keep order history intact: archive instead of hard delete.
      await prisma.product.update({ where: { id: req.params.id }, data: { isActive: false } });
      return res.json({
        success: true,
        archived: true,
        message: 'Product has existing orders, so it was archived (hidden from the store) instead of deleted',
      });
    }
    await prisma.product.delete({ where: { id: req.params.id } });
    res.json({ success: true, archived: false, message: 'Product deleted' });
  }),
);

export default router;
