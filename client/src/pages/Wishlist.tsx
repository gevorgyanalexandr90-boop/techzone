import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { ProductGrid } from '@/components/product/ProductCard';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { useApi } from '@/hooks/useApi';
import type { Product } from '@/lib/types';
import { useWishlist } from '@/store/wishlist';

export default function Wishlist() {
  const { data, loading, error, refetch } = useApi<Product[]>('/wishlist');
  const ids = useWishlist((s) => s.ids);
  // Products removed via the heart button disappear immediately.
  const visible = data?.filter((p) => ids.has(p.id));

  useEffect(() => {
    useWishlist.getState().load();
  }, []);

  return (
    <div className="container-tz py-10">
      <h1 className="text-3xl font-bold">Wishlist</h1>
      <p className="mt-1 text-slate-500">{visible ? `${visible.length} saved item${visible.length === 1 ? '' : 's'}` : ' '}</p>
      <div className="mt-8">
        {error ? (
          <ErrorState message={error} onRetry={refetch} />
        ) : !loading && !visible?.length ? (
          <EmptyState
            icon={<Heart />}
            title="Your wishlist is empty"
            description="Tap the heart on any product to save it for later."
            action={
              <Link to="/shop">
                <Button>Discover products</Button>
              </Link>
            }
          />
        ) : (
          <ProductGrid products={visible} loading={loading} count={4} />
        )}
      </div>
    </div>
  );
}
