import { z } from 'zod';
import { Prisma, prisma } from '../../lib/prisma';

const csv = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => (v === undefined ? [] : (Array.isArray(v) ? v : v.split(',')).map((s) => s.trim()).filter(Boolean)));

const bool = z
  .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === true || v === 'true' || v === '1'));

export const productQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().optional(), // slug
  brand: csv, // brand slugs
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  inStock: bool,
  onSale: bool,
  featured: bool,
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'popular', 'rating', 'name']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(12),
  includeInactive: bool, // admin only, enforced in route
});

export type ProductQuery = z.infer<typeof productQuerySchema>;

export const productListInclude = {
  category: { select: { id: true, name: true, slug: true } },
  brand: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.ProductInclude;

export function buildProductWhere(q: ProductQuery, allowInactive = false): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {};
  const and: Prisma.ProductWhereInput[] = [];

  if (!(allowInactive && q.includeInactive)) where.isActive = true;

  if (q.q) {
    const terms = q.q.split(/\s+/).filter(Boolean).slice(0, 6);
    for (const term of terms) {
      and.push({
        OR: [
          { name: { contains: term, mode: 'insensitive' } },
          { shortDesc: { contains: term, mode: 'insensitive' } },
          { sku: { contains: term, mode: 'insensitive' } },
          { brand: { name: { contains: term, mode: 'insensitive' } } },
          { category: { name: { contains: term, mode: 'insensitive' } } },
        ],
      });
    }
  }
  if (q.category) where.category = { slug: q.category };
  if (q.brand.length) where.brand = { slug: { in: q.brand } };
  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    where.price = {
      ...(q.minPrice !== undefined ? { gte: q.minPrice } : {}),
      ...(q.maxPrice !== undefined ? { lte: q.maxPrice } : {}),
    };
  }
  if (q.minRating) where.ratingAvg = { gte: q.minRating };
  if (q.inStock) where.stock = { gt: 0 };
  if (q.onSale) where.compareAtPrice = { not: null };
  if (q.featured !== undefined) where.isFeatured = q.featured;
  if (and.length) where.AND = and;
  return where;
}

export function buildProductOrder(sort: ProductQuery['sort']): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case 'price_asc':
      return [{ price: 'asc' }];
    case 'price_desc':
      return [{ price: 'desc' }];
    case 'popular':
      return [{ soldCount: 'desc' }, { ratingCount: 'desc' }];
    case 'rating':
      return [{ ratingAvg: 'desc' }, { ratingCount: 'desc' }];
    case 'name':
      return [{ name: 'asc' }];
    default:
      return [{ createdAt: 'desc' }];
  }
}

/** Recomputes the cached rating aggregate on a product. */
export async function refreshProductRating(productId: string, tx: Prisma.TransactionClient = prisma) {
  const agg = await tx.review.aggregate({ where: { productId }, _avg: { rating: true }, _count: true });
  await tx.product.update({
    where: { id: productId },
    data: { ratingAvg: Math.round((agg._avg.rating ?? 0) * 10) / 10, ratingCount: agg._count },
  });
}
