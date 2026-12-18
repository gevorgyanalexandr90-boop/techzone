import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError, asyncHandler, slugify } from '../../utils/http';

const router = Router();

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(60),
  slug: z.string().trim().max(80).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  icon: z.string().trim().max(40).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { products: { where: { isActive: true } } } } },
    });
    res.json({
      success: true,
      data: categories.map(({ _count, ...c }) => ({ ...c, productCount: _count.products })),
    });
  }),
);

router.get(
  '/:slug',
  asyncHandler(async (req, res) => {
    const category = await prisma.category.findUnique({ where: { slug: req.params.slug } });
    if (!category) throw AppError.notFound('Category not found');
    res.json({ success: true, data: category });
  }),
);

router.post(
  '/',
  ...requireAdmin,
  validate(categorySchema),
  asyncHandler(async (req, res) => {
    const data = req.body as z.infer<typeof categorySchema>;
    const category = await prisma.category.create({
      data: { ...data, slug: slugify(data.slug || data.name) },
    });
    res.status(201).json({ success: true, data: category });
  }),
);

router.patch(
  '/:id',
  ...requireAdmin,
  validate(categorySchema.partial()),
  asyncHandler(async (req, res) => {
    const data = req.body as Partial<z.infer<typeof categorySchema>>;
    const category = await prisma.category.update({
      where: { id: req.params.id },
      data: { ...data, ...(data.slug || data.name ? { slug: slugify(data.slug || data.name!) } : {}) },
    });
    res.json({ success: true, data: category });
  }),
);

router.delete(
  '/:id',
  ...requireAdmin,
  asyncHandler(async (req, res) => {
    const count = await prisma.product.count({ where: { categoryId: req.params.id } });
    if (count > 0) throw AppError.conflict(`Cannot delete: ${count} product(s) still belong to this category`);
    await prisma.category.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Category deleted' });
  }),
);

export default router;
