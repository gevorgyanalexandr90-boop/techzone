import { lazy, Suspense, useEffect } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AccountLayout, RequireAuth, ScrollToTop, StoreLayout } from '@/components/layout/Layouts';
import { Button } from '@/components/ui/Button';
import { PageLoader } from '@/components/ui/Feedback';
import { api } from '@/lib/api';
import type { User } from '@/lib/types';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { useConfig } from '@/store/config';
import { useTheme } from '@/store/theme';
import { useWishlist } from '@/store/wishlist';
import Home from '@/pages/Home';

const Shop = lazy(() => import('@/pages/Shop'));
const ProductDetail = lazy(() => import('@/pages/ProductDetail'));
const Cart = lazy(() => import('@/pages/Cart'));
const Checkout = lazy(() => import('@/pages/Checkout'));
const OrderConfirmation = lazy(() => import('@/pages/OrderConfirmation'));
const Wishlist = lazy(() => import('@/pages/Wishlist'));
const Login = lazy(() => import('@/pages/Auth').then((m) => ({ default: m.Login })));
const Register = lazy(() => import('@/pages/Auth').then((m) => ({ default: m.Register })));
const Profile = lazy(() => import('@/pages/account/Profile'));
const OrderHistory = lazy(() => import('@/pages/account/Orders').then((m) => ({ default: m.OrderHistory })));
const OrderDetail = lazy(() => import('@/pages/account/Orders').then((m) => ({ default: m.OrderDetail })));
const Addresses = lazy(() => import('@/pages/account/Addresses'));
const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('@/pages/admin/Dashboard'));
const AdminProducts = lazy(() => import('@/pages/admin/Products'));
const AdminProductForm = lazy(() => import('@/pages/admin/ProductForm'));
const AdminOrders = lazy(() => import('@/pages/admin/Orders'));
const AdminCustomers = lazy(() => import('@/pages/admin/Customers'));
const AdminCategories = lazy(() => import('@/pages/admin/Categories'));
const AdminInventory = lazy(() => import('@/pages/admin/Inventory'));

function NotFound() {
  return (
    <div className="container-tz flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="font-display text-8xl font-extrabold text-gradient">404</p>
      <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-slate-500">The page you’re looking for doesn’t exist or has moved.</p>
      <Link to="/" className="mt-8">
        <Button>Back to home</Button>
      </Link>
    </div>
  );
}

/** Restores the session on load: verifies the token, loads cart, wishlist and store config. */
function useBootstrap() {
  const token = useAuth((s) => s.token);
  useEffect(() => {
    useConfig.getState().load();
  }, []);
  useEffect(() => {
    (async () => {
      if (token) {
        try {
          const me = await api.get<User>('/auth/me');
          useAuth.getState().setUser(me.data);
          useWishlist.getState().load();
        } catch {
          /* invalid token is cleared by the api client */
        }
      }
      useCart.getState().refresh().catch(() => undefined);
    })();
  }, [token]);
}

export default function App() {
  useBootstrap();
  const theme = useTheme((s) => s.theme);
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<StoreLayout />}>
            <Route index element={<Home />} />
            <Route path="shop" element={<Shop />} />
            <Route path="product/:slug" element={<ProductDetail />} />
            <Route path="cart" element={<Cart />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
            <Route path="order-confirmation/:id" element={<RequireAuth><OrderConfirmation /></RequireAuth>} />
            <Route path="wishlist" element={<RequireAuth><Wishlist /></RequireAuth>} />
            <Route path="account" element={<RequireAuth><AccountLayout /></RequireAuth>}>
              <Route index element={<Profile />} />
              <Route path="orders" element={<OrderHistory />} />
              <Route path="orders/:id" element={<OrderDetail />} />
              <Route path="addresses" element={<Addresses />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="admin" element={<RequireAuth admin><AdminLayout /></RequireAuth>}>
            <Route index element={<AdminDashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="products/new" element={<AdminProductForm />} />
            <Route path="products/:id" element={<AdminProductForm />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="inventory" element={<AdminInventory />} />
          </Route>
        </Routes>
      </Suspense>
      <Toaster position="bottom-right" theme={theme} richColors closeButton toastOptions={{ className: 'font-sans' }} />
    </>
  );
}
