import { Router } from 'express';
import { z } from 'zod';
import { Prisma, prisma } from '../../lib/prisma';
import { requireAdmin } from '../../middleware/auth';
import { imageUpload, removeLocalImage, storeImage } from '../../middleware/upload';
import { validate } from '../../middleware/validate';
import { AppError, asyncHandler, toNumber } from '../../utils/http';
import { serializeOrder, serializeProduct } from '../../utils/serialize';
import { productListInclude } from '../catalog/products.service';
import { changeOrderStatus, orderInclude } from '../shop/orders.service';

const router = Router();
router.use(...requireAdmin);

const ORDER_STATUSES = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const;
const PAYMENT_STATUSES = ['PENDING', 'PAID', 'REFUNDED', 'FAILED'] as const;

const pageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(100).optional(),
});

// ---------- Dashboard ----------
router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const notCancelled: Prisma.OrderWhereInput = { status: { not: 'CANCELLED' } };
    const since30 = new Date(Date.now() - 29 * 24 * 3600 * 1000);
    since30.setHours(0, 0, 0, 0);
    const prev30 = new Date(since30.getTime() - 30 * 24 * 3600 * 1000);

    const [
      revenueAgg,
      totalOrders,
      totalCustomers,
      totalProducts,
      last30Agg,
      prev30Agg,
      byStatus,
      recentOrders,
      lowStock,
      topProducts,
      daily,
      monthly,
      categorySales,
    ] = await Promise.all([
      prisma.order.aggregate({ where: notCancelled, _sum: { total: true } }),
      prisma.order.count(),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.order.aggregate({ where: { ...notCancelled, createdAt: { gte: since30 } }, _sum: { total: true }, _count: true }),
      prisma.order.aggregate({
        where: { ...notCancelled, createdAt: { gte: prev30, lt: since30 } },
        _sum: { total: true },
        _count: true,
      }),
      prisma.order.groupBy({ by: ['status'], _count: true }),
      prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 6, include: orderInclude }),
      prisma.$queryRaw<{ id: string; name: string; stock: number; lowStockAlert: number; images: string[] }[]>`
        SELECT id, name, stock, "lowStockAlert", images FROM "Product"
        WHERE "isActive" = true AND stock <= "lowStockAlert" ORDER BY stock ASC LIMIT 8`,
      prisma.product.findMany({
        where: { isActive: true },
        orderBy: { soldCount: 'desc' },
        take: 5,
        select: { id: true, name: true, images: true, soldCount: true, price: true, slug: true },
      }),
      prisma.$queryRaw<{ day: Date; revenue: unknown; orders: bigint }[]>`
        SELECT date_trunc('day', "createdAt") AS day, COALESCE(SUM(total), 0) AS revenue, COUNT(*) AS orders
        FROM "Order" WHERE status <> 'CANCELLED' AND "createdAt" >= ${since30}
        GROUP BY 1 ORDER BY 1`,
      prisma.$queryRaw<{ month: Date; revenue: unknown; orders: bigint }[]>`
        SELECT date_trunc('month', "createdAt") AS month, COALESCE(SUM(total), 0) AS revenue, COUNT(*) AS orders
        FROM "Order" WHERE status <> 'CANCELLED' AND "createdAt" >= date_trunc('month', NOW()) - INTERVAL '11 months'
        GROUP BY 1 ORDER BY 1`,
      prisma.$queryRaw<{ name: string; revenue: unknown }[]>`
        SELECT c.name, COALESCE(SUM(oi."unitPrice" * oi.quantity), 0) AS revenue
        FROM "OrderItem" oi
        JOIN "Order" o ON o.id = oi."orderId" AND o.status <> 'CANCELLED'
        JOIN "Product" p ON p.id = oi."productId"
        JOIN "Category" c ON c.id = p."categoryId"
        GROUP BY c.name ORDER BY revenue DESC LIMIT 6`,
    ]);

    // Fill gaps so charts show a continuous series.
    const dayKey = (d: Date) => d.toISOString().slice(0, 10);
    const dailyMap = new Map(daily.map((d) => [dayKey(new Date(d.day)), d]));
    const revenueDaily = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(since30.getTime() + i * 24 * 3600 * 1000);
      const row = dailyMap.get(dayKey(d));
      return { date: dayKey(d), revenue: toNumber(row?.revenue), orders: Number(row?.orders ?? 0) };
    });

    const monthKey = (d: Date) => d.toISOString().slice(0, 7);
    const monthlyMap = new Map(monthly.map((m) => [monthKey(new Date(m.month)), m]));
    const now = new Date();
    const revenueMonthly = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1));
      const row = monthlyMap.get(monthKey(d));
      return { month: monthKey(d), revenue: toNumber(row?.revenue), orders: Number(row?.orders ?? 0) };
    });

    const pct = (cur: number, prev: number) => (prev === 0 ? (cur > 0 ? 100 : 0) : Math.round(((cur - prev) / prev) * 1000) / 10);
    const cur30 = toNumber(last30Agg._sum.total);
    const prevRev = toNumber(prev30Agg._sum.total);

    res.json({
      success: true,
      data: {
        totals: {
          revenue: toNumber(revenueAgg._sum.total),
          orders: totalOrders,
          customers: totalCustomers,
          products: totalProducts,
          revenue30: cur30,
          revenueChange: pct(cur30, prevRev),
          orders30: last30Agg._count,
          ordersChange: pct(last30Agg._count, prev30Agg._count),
          averageOrderValue: last30Agg._count ? Math.round((cur30 / last30Agg._count) * 100) / 100 : 0,
        },
        ordersByStatus: Object.fromEntries(ORDER_STATUSES.map((s) => [s, byStatus.find((b) => b.status === s)?._count ?? 0])),
        revenueDaily,
        revenueMonthly,
        categorySales: categorySales.map((c) => ({ name: c.name, revenue: toNumber(c.revenue) })),
        recentOrders: recentOrders.map(serializeOrder),
        lowStock,
        topProducts: topProducts.map(serializeProduct),
      },
    });
  }),
);

// ---------- Products (admin list includes inactive) ----------
router.get(
  '/products',
  validate(
    pageQuery.extend({
      category: z.string().optional(),
      status: z.enum(['all', 'active', 'inactive', 'low', 'out']).default('all'),
    }),
    'query',
  ),
  asyncHandler(async (req, res) => {
    const { page, limit, q, category, status } = req.query as unknown as z.infer<typeof pageQuery> & {
      category?: string;
      status: string;
    };
    const where: Prisma.ProductWhereInput = {};
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } },
        { brand: { name: { contains: q, mode: 'insensitive' } } },
      ];
    }
    if (category) where.categoryId = category;
    if (status === 'active') where.isActive = true;
    if (status === 'inactive') where.isActive = false;
    if (status === 'out') where.stock = 0;
    if (status === 'low') where.stock = { gt: 0, lte: 5 };

    const [total, items] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: productListInclude,
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    res.json({
      success: true,
      data: items.map(serializeProduct),
      meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  }),
);

router.get(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findUnique({ where: { id: req.params.id }, include: productListInclude });
    if (!product) throw AppError.notFound('Product not found');
    res.json({ success: true, data: serializeProduct(product) });
  }),
);

// ---------- Orders ----------
router.get(
  '/orders',
  validate(pageQuery.extend({ status: z.enum(ORDER_STATUSES).optional() }), 'query'),
  asyncHandler(async (req, res) => {
    const { page, limit, q, status } = req.query as unknown as z.infer<typeof pageQuery> & {
      status?: (typeof ORDER_STATUSES)[number];
    };
    const where: Prisma.OrderWhereInput = {};
    if (status) where.status = status;
    if (q) {
      where.OR = [
        { orderNumber: { contains: q, mode: 'insensitive' } },
        { customerName: { contains: q, mode: 'insensitive' } },
        { customerEmail: { contains: q, mode: 'insensitive' } },
      ];
    }
    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: orderInclude,
        orderBy: { createdAt: 'desc' },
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

router.patch(
  '/orders/:id/status',
  validate(z.object({ status: z.enum(ORDER_STATUSES) })),
  asyncHandler(async (req, res) => {
    const order = await changeOrderStatus(req.params.id, req.body.status, 'admin');
    res.json({ success: true, data: serializeOrder(order) });
  }),
);

router.patch(
  '/orders/:id/payment',
  validate(z.object({ paymentStatus: z.enum(PAYMENT_STATUSES) })),
  asyncHandler(async (req, res) => {
    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: { paymentStatus: req.body.paymentStatus },
      include: orderInclude,
    });
    res.json({ success: true, data: serializeOrder(order) });
  }),
);

// ---------- Customers ----------
router.get(
  '/customers',
  validate(pageQuery.extend({ role: z.enum(['CUSTOMER', 'ADMIN']).optional() }), 'query'),
  asyncHandler(async (req, res) => {
    const { page, limit, q, role } = req.query as unknown as z.infer<typeof pageQuery> & { role?: 'CUSTOMER' | 'ADMIN' };
    const where: Prisma.UserWhereInput = {};
    if (role) where.role = role;
    if (q) {
      where.OR = [
        { email: { contains: q, mode: 'insensitive' } },
        { firstName: { contains: q, mode: 'insensitive' } },
        { lastName: { contains: q, mode: 'insensitive' } },
      ];
    }
    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          role: true,
          isActive: true,
          createdAt: true,
          _count: { select: { orders: true } },
        },
      }),
    ]);
    const spend = await prisma.order.groupBy({
      by: ['userId'],
      where: { userId: { in: users.map((u) => u.id) }, status: { not: 'CANCELLED' } },
      _sum: { total: true },
    });
    const spendMap = new Map(spend.map((s) => [s.userId, toNumber(s._sum.total)]));
    res.json({
      success: true,
      data: users.map(({ _count, ...u }) => ({ ...u, orderCount: _count.orders, totalSpent: spendMap.get(u.id) ?? 0 })),
      meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  }),
);

router.get(
  '/customers/:id',
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        addresses: true,
        orders: { orderBy: { createdAt: 'desc' }, take: 20, include: { items: true } },
      },
    });
    if (!user) throw AppError.notFound('Customer not found');
    res.json({ success: true, data: { ...user, orders: user.orders.map(serializeOrder) } });
  }),
);

router.patch(
  '/customers/:id',
  validate(z.object({ isActive: z.boolean().optional(), role: z.enum(['CUSTOMER', 'ADMIN']).optional() })),
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user!.id) throw AppError.badRequest('You cannot change your own role or status');
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: req.body,
      select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true },
    });
    res.json({ success: true, data: user });
  }),
);

// ---------- Inventory ----------
router.get(
  '/inventory',
  validate(pageQuery.extend({ filter: z.enum(['all', 'low', 'out']).default('all') }), 'query'),
  asyncHandler(async (req, res) => {
    const { page, limit, q, filter } = req.query as unknown as z.infer<typeof pageQuery> & { filter: string };
    const conds: Prisma.Sql[] = [Prisma.sql`TRUE`];
    if (q) conds.push(Prisma.sql`(p.name ILIKE ${'%' + q + '%'} OR p.sku ILIKE ${'%' + q + '%'})`);
    if (filter === 'low') conds.push(Prisma.sql`p.stock > 0 AND p.stock <= p."lowStockAlert"`);
    if (filter === 'out') conds.push(Prisma.sql`p.stock = 0`);
    const whereSql = Prisma.join(conds, ' AND ');

    const [countRows, rows, summary] = await Promise.all([
      prisma.$queryRaw<{ count: bigint }[]>`SELECT COUNT(*) FROM "Product" p WHERE ${whereSql}`,
      prisma.$queryRaw<
        { id: string; name: string; sku: string; stock: number; lowStockAlert: number; images: string[]; isActive: boolean; soldCount: number; price: unknown; category: string }[]
      >`SELECT p.id, p.name, p.sku, p.stock, p."lowStockAlert", p.images, p."isActive", p."soldCount", p.price, c.name AS category
        FROM "Product" p JOIN "Category" c ON c.id = p."categoryId"
        WHERE ${whereSql} ORDER BY p.stock ASC, p.name ASC
        LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      prisma.$queryRaw<{ total_units: bigint; stock_value: unknown; low: bigint; out: bigint }[]>`
        SELECT COALESCE(SUM(stock),0) AS total_units, COALESCE(SUM(stock * price),0) AS stock_value,
               COUNT(*) FILTER (WHERE stock > 0 AND stock <= "lowStockAlert") AS low,
               COUNT(*) FILTER (WHERE stock = 0) AS out
        FROM "Product" WHERE "isActive" = true`,
    ]);
    const total = Number(countRows[0]?.count ?? 0);
    const s = summary[0];
    res.json({
      success: true,
      data: rows.map((r) => ({ ...r, price: toNumber(r.price) })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        summary: {
          totalUnits: Number(s?.total_units ?? 0),
          stockValue: toNumber(s?.stock_value),
          lowStock: Number(s?.low ?? 0),
          outOfStock: Number(s?.out ?? 0),
        },
      },
    });
  }),
);

router.post(
  '/inventory/:id/adjust',
  validate(
    z.object({
      change: z.coerce.number().int().refine((n) => n !== 0, 'Change cannot be zero'),
      reason: z.string().trim().min(2, 'Reason is required').max(120),
    }),
  ),
  asyncHandler(async (req, res) => {
    const { change, reason } = req.body as { change: number; reason: string };
    const product = await prisma.$transaction(async (tx) => {
      const p = await tx.product.findUnique({ where: { id: req.params.id } });
      if (!p) throw AppError.notFound('Product not found');
      if (p.stock + change < 0) throw AppError.badRequest(`Stock cannot go below zero (current: ${p.stock})`);
      await tx.stockMovement.create({ data: { productId: p.id, change, reason } });
      return tx.product.update({ where: { id: p.id }, data: { stock: { increment: change } } });
    });
    res.json({ success: true, data: { id: product.id, stock: product.stock } });
  }),
);

router.get(
  '/inventory/movements',
  asyncHandler(async (req, res) => {
    const productId = typeof req.query.productId === 'string' ? req.query.productId : undefined;
    const movements = await prisma.stockMovement.findMany({
      where: productId ? { productId } : {},
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { product: { select: { name: true, sku: true } } },
    });
    res.json({ success: true, data: movements });
  }),
);

// ---------- Uploads ----------
router.post(
  '/uploads',
  imageUpload.array('images', 8),
  asyncHandler(async (req, res) => {
    const files = (req.files as Express.Multer.File[]) ?? [];
    if (!files.length) throw AppError.badRequest('No images were uploaded');
    const stored = [];
    for (const f of files) stored.push(await storeImage(f));
    res.status(201).json({ success: true, data: stored });
  }),
);

router.delete(
  '/uploads/:filename',
  asyncHandler(async (req, res) => {
    await removeLocalImage(req.params.filename);
    res.json({ success: true, message: 'Image removed' });
  }),
);

export default router;
