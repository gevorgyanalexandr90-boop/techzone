import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError, asyncHandler, slugify } from '../../utils/http';

const router = Router();

const brandSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(60),
  logoUrl: z.string().trim().max(500).optional().nullable(),
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const brands = await prisma.brand.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: { where: { isActive: true } } } } },
    });
    res.json({ success: true, data: brands.map(({ _count, ...b }) => ({ ...b, productCount: _count.products })) });
  }),
);

router.post(
  '/',
  ...requireAdmin,
  validate(brandSchema),
  asyncHandler(async (req, res) => {
    const data = req.body as z.infer<typeof brandSchema>;
    const brand = await prisma.brand.create({ data: { ...data, slug: slugify(data.name) } });
    res.status(201).json({ success: true, data: brand });
  }),
);

router.patch(
  '/:id',
  ...requireAdmin,
  validate(brandSchema.partial()),
  asyncHandler(async (req, res) => {
    const data = req.body as Partial<z.infer<typeof brandSchema>>;
    const brand = await prisma.brand.update({
      where: { id: req.params.id },
      data: { ...data, ...(data.name ? { slug: slugify(data.name) } : {}) },
    });
    res.json({ success: true, data: brand });
  }),
);

router.delete(
  '/:id',
  ...requireAdmin,
  asyncHandler(async (req, res) => {
    const count = await prisma.product.count({ where: { brandId: req.params.id } });
    if (count > 0) throw AppError.conflict(`Cannot delete: ${count} product(s) use this brand`);
    await prisma.brand.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Brand deleted' });
  }),
);

export default router;
