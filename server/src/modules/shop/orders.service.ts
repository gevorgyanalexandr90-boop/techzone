import crypto from 'crypto';
import { Prisma, prisma } from '../../lib/prisma';
import { AppError } from '../../utils/http';
import { computeTotals, unitPriceFor } from './pricing';

export type OrderStatus = 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PaymentMethod = 'CARD' | 'PAYPAL' | 'CASH_ON_DELIVERY' | 'BANK_TRANSFER';

export interface ShippingAddress {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state?: string | null;
  postalCode: string;
  country: string;
}

export interface CreateOrderInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  notes?: string | null;
  saveAddress?: boolean;
}

export const orderInclude = {
  items: { orderBy: { productName: 'asc' } },
  user: { select: { id: true, firstName: true, lastName: true, email: true } },
} satisfies Prisma.OrderInclude;

function orderNumber() {
  const d = new Date();
  const ymd = `${d.getFullYear().toString().slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `TZ-${ymd}-${crypto.randomInt(10000, 99999)}`;
}

/** Valid forward transitions for order status. */
export const STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'DELIVERED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
};

/**
 * Creates an order from the user's cart inside a single transaction:
 * validates stock, decrements it atomically (guarding against races), logs
 * stock movements, increments sold counts, and clears the cart.
 */
export async function createOrderFromCart(userId: string, input: CreateOrderInput) {
  return prisma.$transaction(
    async (tx) => {
      const cart = await tx.cartItem.findMany({ where: { userId }, include: { product: true } });
      if (!cart.length) throw AppError.badRequest('Your cart is empty');

      let subtotal = 0;
      const lines = cart.map((item) => {
        if (!item.product.isActive) throw AppError.badRequest(`${item.product.name} is no longer available`);
        const unitPrice = unitPriceFor(item.product, item.storage);
        subtotal += unitPrice * item.quantity;
        return { item, unitPrice };
      });

      for (const { item } of lines) {
        // Conditional decrement: fails if another order took the stock first.
        const updated = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity }, soldCount: { increment: item.quantity } },
        });
        if (updated.count === 0) {
          const fresh = await tx.product.findUnique({ where: { id: item.productId }, select: { stock: true } });
          throw AppError.badRequest(
            `Not enough stock for ${item.product.name}. Only ${fresh?.stock ?? 0} left — please update your cart.`,
          );
        }
      }

      const totals = computeTotals(subtotal);
      const order = await tx.order.create({
        data: {
          orderNumber: orderNumber(),
          userId,
          paymentMethod: input.paymentMethod,
          paymentStatus: 'PENDING',
          ...totals,
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          customerPhone: input.customerPhone,
          shippingAddress: input.shippingAddress as unknown as Prisma.InputJsonValue,
          notes: input.notes || null,
          items: {
            create: lines.map(({ item, unitPrice }) => ({
              productId: item.productId,
              productName: item.product.name,
              image: item.product.images[0] ?? null,
              unitPrice,
              quantity: item.quantity,
              color: item.color,
              storage: item.storage,
            })),
          },
        },
        include: orderInclude,
      });

      await tx.stockMovement.createMany({
        data: lines.map(({ item }) => ({
          productId: item.productId,
          change: -item.quantity,
          reason: `Order ${order.orderNumber}`,
        })),
      });

      await tx.cartItem.deleteMany({ where: { userId } });

      if (input.saveAddress) {
        const a = input.shippingAddress;
        const dup = await tx.address.findFirst({ where: { userId, line1: a.line1, postalCode: a.postalCode } });
        if (!dup) {
          const count = await tx.address.count({ where: { userId } });
          await tx.address.create({
            data: { ...a, userId, label: count === 0 ? 'Home' : `Address ${count + 1}`, isDefault: count === 0 },
          });
        }
      }

      return order;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 15000 },
  );
}

/** Changes status and restocks items if the order gets cancelled. */
export async function changeOrderStatus(orderId: string, next: OrderStatus, actor: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) throw AppError.notFound('Order not found');
    if (order.status === next) return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: orderInclude });
    if (!STATUS_FLOW[order.status as OrderStatus].includes(next)) {
      throw AppError.badRequest(`Cannot change order from ${order.status} to ${next}`);
    }

    if (next === 'CANCELLED') {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity }, soldCount: { decrement: item.quantity } },
        });
      }
      await tx.stockMovement.createMany({
        data: order.items.map((i) => ({
          productId: i.productId,
          change: i.quantity,
          reason: `Order ${order.orderNumber} cancelled by ${actor}`,
        })),
      });
    }

    const paymentStatus =
      next === 'CANCELLED' && order.paymentStatus === 'PAID'
        ? 'REFUNDED'
        : next === 'DELIVERED' && order.paymentMethod === 'CASH_ON_DELIVERY'
          ? 'PAID'
          : order.paymentStatus;

    return tx.order.update({
      where: { id: orderId },
      data: { status: next, paymentStatus },
      include: orderInclude,
    });
  });
}
