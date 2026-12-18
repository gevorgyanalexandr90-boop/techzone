import { Router } from 'express';
import { prisma } from '../../lib/prisma';
import { requireAuth } from '../../middleware/auth';
import { AppError, asyncHandler } from '../../utils/http';
import { refreshProductRating } from './products.service';

const router = Router();

/** Recent high-rated reviews for the storefront testimonials section. */
router.get(
  '/recent',
  asyncHandler(async (req, res) => {
    const limit = Math.min(12, Math.max(1, Number(req.query.limit) || 6));
    const reviews = await prisma.review.findMany({
      where: { rating: { gte: 4 }, product: { isActive: true } },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        user: { select: { firstName: true, lastName: true, avatarUrl: true } },
        product: { select: { name: true, slug: true, images: true } },
      },
    });
    res.json({
      success: true,
      data: reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        verified: r.verified,
        createdAt: r.createdAt,
        user: { name: `${r.user.firstName} ${r.user.lastName.charAt(0)}.`, avatarUrl: r.user.avatarUrl },
        product: { name: r.product.name, slug: r.product.slug, image: r.product.images[0] ?? null },
      })),
    });
  }),
);

/** Delete a review: the author or an admin. */
router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const review = await prisma.review.findUnique({ where: { id: req.params.id } });
    if (!review) throw AppError.notFound('Review not found');
    if (review.userId !== req.user!.id && req.user!.role !== 'ADMIN') throw AppError.forbidden();
    await prisma.$transaction(async (tx) => {
      await tx.review.delete({ where: { id: review.id } });
      await refreshProductRating(review.productId, tx);
    });
    res.json({ success: true, message: 'Review deleted' });
  }),
);

export default router;
