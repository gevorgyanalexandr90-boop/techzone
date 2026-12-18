import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import type { User } from '@/lib/types';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { useWishlist } from '@/store/wishlist';

/** Shared sign-in / sign-out side effects (cart merge, wishlist load). */
export function useSession() {
  const navigate = useNavigate();
  const setSession = useAuth((s) => s.setSession);
  const clear = useAuth((s) => s.clear);

  const signIn = async (token: string, user: User) => {
    setSession(token, user);
    try {
      const skipped = await useCart.getState().mergeGuest();
      skipped.forEach((m) => toast.warning(m));
    } catch {
      /* cart merge is best-effort */
    }
    useWishlist.getState().load();
  };

  const signOut = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* ignore network errors on logout */
    }
    clear();
    useWishlist.getState().reset();
    useCart.getState().reset();
    toast.success('Signed out');
    navigate('/');
  };

  return { signIn, signOut };
}
