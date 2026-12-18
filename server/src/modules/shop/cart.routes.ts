import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError, asyncHandler } from '../../utils/http';
import { serializeProduct } from '../../utils/serialize';
import { computeTotals, unitPriceFor } from './pricing';

const router = Router();
router.use(requireAuth);

const MAX_QTY = 10;

const addSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(MAX_QTY).default(1),
  color: z.string().trim().max(40).default(''),
  storage: z.string().trim().max(20).default(''),
});
const updateSchema = z.object({ quantity: z.coerce.number().int().min(1).max(MAX_QTY) });
const mergeSchema = z.object({ items: z.array(addSchema).max(50) });

/** Builds the full cart response with live prices, stock state and totals. */
export async function getCart(userId: string) {
  const items = await prisma.cartItem.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    include: {
      product: {
        include: { brand: { select: { name: true } }, category: { select: { name: true, slug: true } } },
      },
    },
  });

  const lines = items.map((item) => {
    const unitPrice = unitPriceFor(item.product, item.storage);
    const available = item.product.isActive ? item.product.stock : 0;
    return {
      id: item.id,
      quantity: item.quantity,
      color: item.color,
      storage: item.storage,
      unitPrice,
      lineTotal: Math.round(unitPrice * item.quantity * 100) / 100,
      available,
      isAvailable: available >= item.quantity,
      product: serializeProduct(item.product),
    };
  });

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  return {
    items: lines,
    itemCount: lines.reduce((s, l) => s + l.quantity, 0),
    ...computeTotals(subtotal),
  };
}

async function addOrIncrement(userId: string, input: z.infer<typeof addSchema>) {
  const product = await prisma.product.findUnique({ where: { id: input.productId } });
  if (!product || !product.isActive) throw AppError.notFound('Product not found');
  if (product.stock <= 0) throw AppError.badRequest(`${product.name} is out of stock`);

  const colors = (product.colors as { name: string }[]) ?? [];
  const storages = (product.storageOptions as { label: string }[]) ?? [];
  const color = colors.length ? (colors.some((c) => c.name === input.color) ? input.color : colors[0].name) : '';
  const storage = storages.length
    ? storages.some((s) => s.label === input.storage)
      ? input.storage
      : storages[0].label
    : '';

  const key = { userId_productId_color_storage: { userId, productId: product.id, color, storage } };
  const existing = await prisma.cartItem.findUnique({ where: key });
  const desired = Math.min(MAX_QTY, (existing?.quantity ?? 0) + input.quantity);
  if (desired > product.stock) {
    throw AppError.badRequest(`Only ${product.stock} unit(s) of ${product.name} available`);
  }
  await prisma.cartItem.upsert({
    where: key,
    create: { userId, productId: product.id, color, storage, quantity: desired },
    update: { quantity: desired },
  });
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json({ success: true, data: await getCart(req.user!.id) });
  }),
);

router.post(
  '/items',
  validate(addSchema),
  asyncHandler(async (req, res) => {
    await addOrIncrement(req.user!.id, req.body);
    res.status(201).json({ success: true, data: await getCart(req.user!.id) });
  }),
);

/** Merge a guest (localStorage) cart into the user's cart after sign-in. Skips unavailable items. */
router.post(
  '/merge',
  validate(mergeSchema),
  asyncHandler(async (req, res) => {
    const skipped: string[] = [];
    for (const item of (req.body as z.infer<typeof mergeSchema>).items) {
      try {
        await addOrIncrement(req.user!.id, item);
      } catch (e) {
        if (e instanceof AppError) skipped.push(e.message);
        else throw e;
      }
    }
    res.json({ success: true, data: await getCart(req.user!.id), skipped });
  }),
);

router.patch(
  '/items/:id',
  validate(updateSchema),
  asyncHandler(async (req, res) => {
    const item = await prisma.cartItem.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
      include: { product: true },
    });
    if (!item) throw AppError.notFound('Cart item not found');
    const { quantity } = req.body as z.infer<typeof updateSchema>;
    if (quantity > item.product.stock) {
      throw AppError.badRequest(`Only ${item.product.stock} unit(s) available`);
    }
    await prisma.cartItem.update({ where: { id: item.id }, data: { quantity } });
    res.json({ success: true, data: await getCart(req.user!.id) });
  }),
);

router.delete(
  '/items/:id',
  asyncHandler(async (req, res) => {
    const { count } = await prisma.cartItem.deleteMany({ where: { id: req.params.id, userId: req.user!.id } });
    if (!count) throw AppError.notFound('Cart item not found');
    res.json({ success: true, data: await getCart(req.user!.id) });
  }),
);

router.delete(
  '/',
  asyncHandler(async (req, res) => {
    await prisma.cartItem.deleteMany({ where: { userId: req.user!.id } });
    res.json({ success: true, data: await getCart(req.user!.id) });
  }),
);

export default router;
