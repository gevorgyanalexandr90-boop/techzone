import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError, asyncHandler } from '../../utils/http';
import { serializeOrder } from '../../utils/serialize';
import { changeOrderStatus, createOrderFromCart, orderInclude } from './orders.service';

const router = Router();
router.use(requireAuth);

const phone = z.string().trim().regex(/^[+0-9 ()-]{6,20}$/, 'Enter a valid phone number');

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name is required').max(100),
  customerEmail: z.string().trim().toLowerCase().email('Enter a valid email'),
  customerPhone: phone,
  shippingAddress: z.object({
    fullName: z.string().trim().min(2).max(100),
    phone,
    line1: z.string().trim().min(3, 'Street address is required').max(200),
    line2: z.string().trim().max(200).optional().nullable(),
    city: z.string().trim().min(2, 'City is required').max(100),
    state: z.string().trim().max(100).optional().nullable(),
    postalCode: z.string().trim().min(2, 'Postal code is required').max(20),
    country: z.string().trim().min(2, 'Country is required').max(100),
  }),
  paymentMethod: z.enum(['CARD', 'PAYPAL', 'CASH_ON_DELIVERY', 'BANK_TRANSFER']),
  notes: z.string().trim().max(500).optional().nullable(),
  saveAddress: z.boolean().optional(),
});

router.post(
  '/',
  validate(createOrderSchema),
  asyncHandler(async (req, res) => {
    const order = await createOrderFromCart(req.user!.id, req.body);
    res.status(201).json({ success: true, data: serializeOrder(order) });
  }),
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const where = { userId: req.user!.id };
    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: { items: true },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    res.json({
      success: true,
      data: orders.map(serializeOrder),
      meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: req.params.id }, { orderNumber: req.params.id }],
        ...(req.user!.role === 'ADMIN' ? {} : { userId: req.user!.id }),
      },
      include: orderInclude,
    });
    if (!order) throw AppError.notFound('Order not found');
    res.json({ success: true, data: serializeOrder(order) });
  }),
);

/** Customers may cancel their own order while it hasn't shipped. */
router.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const order = await prisma.order.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!order) throw AppError.notFound('Order not found');
    if (!['PENDING', 'PROCESSING'].includes(order.status)) {
      throw AppError.badRequest('This order can no longer be cancelled');
    }
    const updated = await changeOrderStatus(order.id, 'CANCELLED', 'customer');
    res.json({ success: true, data: serializeOrder(updated) });
  }),
);

export default router;
