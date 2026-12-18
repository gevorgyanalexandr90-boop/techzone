import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env';
import { prisma } from '../../lib/prisma';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { AppError, asyncHandler } from '../../utils/http';
import { publicUserSelect } from '../../utils/serialize';
import { passwordSchema } from '../auth/auth.routes';

const router = Router();
router.use(requireAuth);

const phone = z
  .string()
  .trim()
  .regex(/^[+0-9 ()-]{6,20}$/, 'Enter a valid phone number');

const profileSchema = z.object({
  firstName: z.string().trim().min(1).max(50).optional(),
  lastName: z.string().trim().min(1).max(50).optional(),
  phone: phone.or(z.literal('')).optional().nullable(),
  avatarUrl: z.string().url().or(z.literal('')).optional().nullable(),
});

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(30).default('Home'),
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  phone,
  line1: z.string().trim().min(3, 'Street address is required').max(200),
  line2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().max(100).optional().nullable(),
  postalCode: z.string().trim().min(2, 'Postal code is required').max(20),
  country: z.string().trim().min(2, 'Country is required').max(100),
  isDefault: z.boolean().optional().default(false),
});

const idParam = z.object({ id: z.string().min(1) });

// ---------- Profile ----------
router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { ...publicUserSelect, _count: { select: { orders: true, wishlist: true, reviews: true } } },
    });
    res.json({ success: true, data: user });
  }),
);

router.patch(
  '/me',
  validate(profileSchema),
  asyncHandler(async (req, res) => {
    const data = req.body as z.infer<typeof profileSchema>;
    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        ...data,
        phone: data.phone === '' ? null : data.phone,
        avatarUrl: data.avatarUrl === '' ? null : data.avatarUrl,
      },
      select: publicUserSelect,
    });
    res.json({ success: true, data: user });
  }),
);

router.patch(
  '/me/password',
  validate(passwordChangeSchema),
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body as z.infer<typeof passwordChangeSchema>;
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) throw AppError.badRequest('Current password is incorrect');
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS) },
    });
    res.json({ success: true, message: 'Password updated' });
  }),
);

// ---------- Addresses ----------
router.get(
  '/me/addresses',
  asyncHandler(async (req, res) => {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ success: true, data: addresses });
  }),
);

router.post(
  '/me/addresses',
  validate(addressSchema),
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const data = req.body as z.infer<typeof addressSchema>;
    const count = await prisma.address.count({ where: { userId } });
    if (count >= 10) throw AppError.badRequest('You can save up to 10 addresses');
    const isDefault = data.isDefault || count === 0;
    const address = await prisma.$transaction(async (tx) => {
      if (isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      return tx.address.create({ data: { ...data, isDefault, userId } });
    });
    res.status(201).json({ success: true, data: address });
  }),
);

router.put(
  '/me/addresses/:id',
  validate(idParam, 'params'),
  validate(addressSchema),
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const existing = await prisma.address.findFirst({ where: { id: req.params.id, userId } });
    if (!existing) throw AppError.notFound('Address not found');
    const data = req.body as z.infer<typeof addressSchema>;
    const address = await prisma.$transaction(async (tx) => {
      if (data.isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      return tx.address.update({ where: { id: existing.id }, data: { ...data, isDefault: data.isDefault || existing.isDefault } });
    });
    res.json({ success: true, data: address });
  }),
);

router.delete(
  '/me/addresses/:id',
  validate(idParam, 'params'),
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const existing = await prisma.address.findFirst({ where: { id: req.params.id, userId } });
    if (!existing) throw AppError.notFound('Address not found');
    await prisma.address.delete({ where: { id: existing.id } });
    if (existing.isDefault) {
      const next = await prisma.address.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } });
      if (next) await prisma.address.update({ where: { id: next.id }, data: { isDefault: true } });
    }
    res.json({ success: true, message: 'Address removed' });
  }),
);

export default router;
