export type Role = 'CUSTOMER' | 'ADMIN';
export type OrderStatus = 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PaymentMethod = 'CARD' | 'PAYPAL' | 'CASH_ON_DELIVERY' | 'BANK_TRANSFER';
export type PaymentStatus = 'PENDING' | 'PAID' | 'REFUNDED' | 'FAILED';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: Role;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
  imageUrl?: string | null;
  sortOrder: number;
  productCount?: number;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  productCount?: number;
}

export interface ColorOption {
  name: string;
  hex: string;
}
export interface StorageOption {
  label: string;
  priceDelta: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  shortDesc?: string | null;
  price: number;
  compareAtPrice: number | null;
  discountPercent: number;
  stock: number;
  lowStockAlert: number;
  images: string[];
  colors: ColorOption[];
  storageOptions: StorageOption[];
  specs: Record<string, string>;
  isFeatured: boolean;
  isActive: boolean;
  soldCount: number;
  ratingAvg: number;
  ratingCount: number;
  categoryId: string;
  brandId: string;
  createdAt: string;
  category?: Pick<Category, 'id' | 'name' | 'slug'>;
  brand?: Pick<Brand, 'id' | 'name' | 'slug'>;
}

export interface ProductDetail extends Product {
  inWishlist: boolean;
  related: Product[];
}

export interface Review {
  id: string;
  rating: number;
  title: string;
  comment: string;
  verified: boolean;
  createdAt: string;
  userId?: string;
  user: { name: string; avatarUrl?: string | null };
  product?: { name: string; slug: string; image: string | null };
}

export interface CartLine {
  id: string;
  quantity: number;
  color: string;
  storage: string;
  unitPrice: number;
  lineTotal: number;
  available: number;
  isAvailable: boolean;
  product: Product;
}

export interface Totals {
  subtotal: number;
  shippingCost: number;
  tax: number;
  discount: number;
  total: number;
}

export interface Cart extends Totals {
  items: CartLine[];
  itemCount: number;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state?: string | null;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export type ShippingAddress = Omit<Address, 'id' | 'label' | 'isDefault'>;

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  image: string | null;
  unitPrice: number;
  quantity: number;
  color: string;
  storage: string;
}

export interface Order extends Totals {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddress;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  user?: { id: string; firstName: string; lastName: string; email: string };
}

export interface PageMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface StoreConfig {
  taxRate: number;
  freeShippingThreshold: number;
  shippingFlatRate: number;
  currency: string;
  bankDetails: string;
}
