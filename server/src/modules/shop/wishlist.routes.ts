import { Router } from 'express';
import { prisma } from '../../lib/prisma';
import { requireAuth } from '../../middleware/auth';
import { AppError, asyncHandler } from '../../utils/http';
import { serializeProduct } from '../../utils/serialize';
import { productListInclude } from '../catalog/products.service';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const items = await prisma.wishlistItem.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: { product: { include: productListInclude } },
    });
    res.json({
      success: true,
      data: items.filter((i) => i.product.isActive).map((i) => ({ ...serializeProduct(i.product), addedAt: i.createdAt })),
    });
  }),
);

router.get(
  '/ids',
  asyncHandler(async (req, res) => {
    const items = await prisma.wishlistItem.findMany({ where: { userId: req.user!.id }, select: { productId: true } });
    res.json({ success: true, data: items.map((i) => i.productId) });
  }),
);

router.post(
  '/:productId',
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findUnique({ where: { id: req.params.productId } });
    if (!product || !product.isActive) throw AppError.notFound('Product not found');
    await prisma.wishlistItem.upsert({
      where: { userId_productId: { userId: req.user!.id, productId: product.id } },
      create: { userId: req.user!.id, productId: product.id },
      update: {},
    });
    res.status(201).json({ success: true, message: 'Added to wishlist' });
  }),
);

router.delete(
  '/:productId',
  asyncHandler(async (req, res) => {
    await prisma.wishlistItem.deleteMany({ where: { userId: req.user!.id, productId: req.params.productId } });
    res.json({ success: true, message: 'Removed from wishlist' });
  }),
);

export default router;
