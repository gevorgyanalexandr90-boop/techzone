import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, GripVertical, ImagePlus, Link2, Loader2, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { ErrorState, PageLoader } from '@/components/ui/Feedback';
import { Checkbox, Input, Select, Textarea } from '@/components/ui/Field';
import { ProductImage } from '@/components/ui/Misc';
import { useApi } from '@/hooks/useApi';
import { api, ApiError, errorMessage } from '@/lib/api';
import type { Brand, Category, ColorOption, Product, StorageOption } from '@/lib/types';
import { cn } from '@/lib/utils';
import { AdminPageHeader } from './AdminLayout';

interface FormState {
  name: string;
  sku: string;
  shortDesc: string;
  description: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  lowStockAlert: string;
  categoryId: string;
  brandId: string;
  images: string[];
  colors: ColorOption[];
  storageOptions: { label: string; priceDelta: string }[];
  specs: { key: string; value: string }[];
  isFeatured: boolean;
  isActive: boolean;
}

const empty: FormState = {
  name: '',
  sku: '',
  shortDesc: '',
  description: '',
  price: '',
  compareAtPrice: '',
  stock: '0',
  lowStockAlert: '5',
  categoryId: '',
  brandId: '',
  images: [],
  colors: [],
  storageOptions: [],
  specs: [{ key: '', value: '' }],
  isFeatured: false,
  isActive: true,
};

function fromProduct(p: Product): FormState {
  return {
    name: p.name,
    sku: p.sku,
    shortDesc: p.shortDesc ?? '',
    description: p.description,
    price: String(p.price),
    compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : '',
    stock: String(p.stock),
    lowStockAlert: String(p.lowStockAlert),
    categoryId: p.categoryId,
    brandId: p.brandId,
    images: p.images,
    colors: p.colors,
    storageOptions: p.storageOptions.map((s: StorageOption) => ({ label: s.label, priceDelta: String(s.priceDelta) })),
    specs: Object.entries(p.specs).map(([key, value]) => ({ key, value })).concat(Object.keys(p.specs).length ? [] : [{ key: '', value: '' }]),
    isFeatured: p.isFeatured,
    isActive: p.isActive,
  };
}

export default function ProductForm() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const { data: product, loading, error } = useApi<Product>(isNew ? null : `/admin/products/${id}`);
  const { data: categories } = useApi<Category[]>('/categories');
  const { data: brands } = useApi<Brand[]>('/brands');
  const [f, setF] = useState<FormState>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (product) setF(fromProduct(product));
  }, [product]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = 8 - f.images.length;
    if (room <= 0) return toast.error('A product can have up to 8 images');
    const list = Array.from(files).slice(0, room);
    const tooBig = list.find((file) => file.size > 5 * 1024 * 1024);
    if (tooBig) return toast.error(`${tooBig.name} is larger than 5MB`);
    const form = new FormData();
    list.forEach((file) => form.append('images', file));
    setUploading(true);
    try {
      const res = await api.upload<{ url: string }[]>('/admin/uploads', form);
      set('images', [...f.images, ...res.data.map((r) => r.url)]);
      toast.success(`${res.data.length} image(s) uploaded`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const addUrl = () => {
    const u = urlDraft.trim();
    if (!/^https?:\/\/.+/i.test(u)) return toast.error('Enter a valid image URL (http/https)');
    if (f.images.length >= 8) return toast.error('A product can have up to 8 images');
    set('images', [...f.images, u]);
    setUrlDraft('');
  };

  const moveImage = (from: number, to: number) => {
    if (from === to) return;
    const imgs = [...f.images];
    const [m] = imgs.splice(from, 1);
    imgs.splice(to, 0, m);
    set('images', imgs);
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = 'Name is required';
    if (f.sku.trim().length < 2) e.sku = 'SKU is required';
    if (f.description.trim().length < 10) e.description = 'Description must be at least 10 characters';
    const price = Number(f.price);
    if (!(price > 0)) e.price = 'Price must be greater than 0';
    if (f.compareAtPrice && !(Number(f.compareAtPrice) > price)) e.compareAtPrice = 'Must be higher than the price';
    if (!/^\d+$/.test(f.stock)) e.stock = 'Stock must be a whole number';
    if (!f.categoryId) e.categoryId = 'Choose a category';
    if (!f.brandId) e.brandId = 'Choose a brand';
    if (!f.images.length) e.images = 'Add at least one image';
    f.colors.forEach((c, k) => {
      if (!c.name.trim()) e[`colors.${k}`] = 'Color name required';
    });
    f.storageOptions.forEach((s, k) => {
      if (!s.label.trim()) e[`storage.${k}`] = 'Label required';
    });
    return e;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error('Please fix the highlighted fields');
      return;
    }
    const body = {
      name: f.name.trim(),
      sku: f.sku.trim(),
      shortDesc: f.shortDesc.trim() || null,
      description: f.description.trim(),
      price: Number(f.price),
      compareAtPrice: f.compareAtPrice ? Number(f.compareAtPrice) : null,
      stock: Number(f.stock),
      lowStockAlert: Number(f.lowStockAlert || 5),
      categoryId: f.categoryId,
      brandId: f.brandId,
      images: f.images,
      colors: f.colors.map((c) => ({ name: c.name.trim(), hex: c.hex })),
      storageOptions: f.storageOptions.map((s) => ({ label: s.label.trim(), priceDelta: Number(s.priceDelta || 0) })),
      specs: Object.fromEntries(f.specs.filter((s) => s.key.trim()).map((s) => [s.key.trim(), s.value.trim()])),
      isFeatured: f.isFeatured,
      isActive: f.isActive,
    };
    setSaving(true);
    try {
      if (isNew) await api.post('/products', body);
      else await api.put(`/products/${id}`, body);
      toast.success(isNew ? 'Product created' : 'Product saved');
      navigate('/admin/products');
    } catch (err) {
      if (err instanceof ApiError && err.errors) setErrors(err.errors);
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (!isNew && loading) return <PageLoader />;
  if (!isNew && error) return <ErrorState message={error} />;

  return (
    <form onSubmit={submit} noValidate>
      <Link to="/admin/products" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-electric-500">
        <ArrowLeft className="h-4 w-4" /> Products
      </Link>
      <AdminPageHeader
        title={isNew ? 'Add product' : `Edit ${product?.name ?? 'product'}`}
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => navigate('/admin/products')}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {isNew ? 'Create product' : 'Save changes'}
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="card space-y-4 p-6">
            <h2 className="font-semibold">General</h2>
            <Input label="Product name" name="name" value={f.name} onChange={(e) => set('name', e.target.value)} error={errors.name} />
            <Input label="Short description" name="shortDesc" value={f.shortDesc} maxLength={200} onChange={(e) => set('shortDesc', e.target.value)} hint="Shown on product cards and the hero banner (max 200 characters)" />
            <Textarea label="Full description" name="description" rows={6} value={f.description} onChange={(e) => set('description', e.target.value)} error={errors.description} />
          </section>

          <section className="card space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Images</h2>
              <span className="text-xs text-slate-500">{f.images.length}/8 · drag to reorder, first is the cover</span>
            </div>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {f.images.map((src, k) => (
                <div
                  key={src + k}
                  draggable
                  onDragStart={() => setDragIdx(k)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null) moveImage(dragIdx, k);
                    setDragIdx(null);
                  }}
                  className={cn('group relative aspect-square cursor-move overflow-hidden rounded-2xl border-2', k === 0 ? 'border-electric-500' : 'border-transparent')}
                >
                  <ProductImage src={src} alt={`Image ${k + 1}`} className="h-full w-full" />
                  {k === 0 && <span className="absolute bottom-2 left-2 rounded-full bg-electric-500 px-2 py-0.5 text-[10px] font-bold text-white">Cover</span>}
                  <GripVertical className="absolute top-2 left-2 h-4 w-4 text-white opacity-0 drop-shadow transition group-hover:opacity-100" />
                  <button type="button" onClick={() => set('images', f.images.filter((_, j) => j !== k))} className="absolute top-2 right-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-ink-950/70 text-white opacity-0 transition group-hover:opacity-100" aria-label="Remove image">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {f.images.length < 8 && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
                  }}
                  disabled={uploading}
                  className={cn('flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-sm text-slate-500 transition hover:border-electric-500 hover:text-electric-500', errors.images ? 'border-rose-500' : 'border-slate-300 dark:border-white/15')}
                >
                  {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
                  <span className="text-xs font-medium">{uploading ? 'Uploading…' : 'Upload'}</span>
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" multiple hidden onChange={(e) => upload(e.target.files)} />
            {errors.images && <p className="text-xs font-medium text-rose-500">{errors.images}</p>}
            <div className="flex gap-2">
              <Input
                name="imageUrl"
                placeholder="…or paste an image URL"
                icon={<Link2 className="h-4 w-4" />}
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addUrl();
                  }
                }}
              />
              <Button type="button" variant="secondary" onClick={addUrl}>
                Add
              </Button>
            </div>
            <p className="text-xs text-slate-500">JPEG, PNG, WEBP, AVIF or GIF · up to 5MB each.</p>
          </section>

          <section className="card space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Color options</h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => set('colors', [...f.colors, { name: '', hex: '#1a1a1a' }])}>
                <Plus className="h-4 w-4" /> Add color
              </Button>
            </div>
            {f.colors.length === 0 && <p className="text-sm text-slate-500">No color options.</p>}
            {f.colors.map((c, k) => (
              <div key={k} className="flex items-start gap-3">
                <input type="color" value={c.hex} onChange={(e) => set('colors', f.colors.map((x, j) => (j === k ? { ...x, hex: e.target.value } : x)))} className="h-11 w-14 cursor-pointer rounded-xl border border-slate-200 bg-transparent p-1 dark:border-white/10" aria-label="Color swatch" />
                <div className="flex-1">
                  <Input name={`color-${k}`} placeholder="Color name, e.g. Midnight Black" value={c.name} onChange={(e) => set('colors', f.colors.map((x, j) => (j === k ? { ...x, name: e.target.value } : x)))} error={errors[`colors.${k}`]} />
                </div>
                <button type="button" onClick={() => set('colors', f.colors.filter((_, j) => j !== k))} className="mt-2.5 cursor-pointer p-1 text-slate-400 hover:text-rose-500" aria-label="Remove color">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </section>

          <section className="card space-y-4 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold">Storage / variant options</h2>
                <p className="text-xs text-slate-500">Price add-on is added to the base price.</p>
              </div>
              <Button type="button" size="sm" variant="ghost" onClick={() => set('storageOptions', [...f.storageOptions, { label: '', priceDelta: '0' }])}>
                <Plus className="h-4 w-4" /> Add option
              </Button>
            </div>
            {f.storageOptions.length === 0 && <p className="text-sm text-slate-500">No variant options.</p>}
            {f.storageOptions.map((s, k) => (
              <div key={k} className="flex items-start gap-3">
                <div className="flex-1">
                  <Input name={`storage-${k}`} placeholder="e.g. 256GB" value={s.label} onChange={(e) => set('storageOptions', f.storageOptions.map((x, j) => (j === k ? { ...x, label: e.target.value } : x)))} error={errors[`storage.${k}`]} />
                </div>
                <div className="w-36">
                  <Input name={`delta-${k}`} type="number" min={0} step="0.01" placeholder="+ $0" value={s.priceDelta} onChange={(e) => set('storageOptions', f.storageOptions.map((x, j) => (j === k ? { ...x, priceDelta: e.target.value } : x)))} />
                </div>
                <button type="button" onClick={() => set('storageOptions', f.storageOptions.filter((_, j) => j !== k))} className="mt-2.5 cursor-pointer p-1 text-slate-400 hover:text-rose-500" aria-label="Remove option">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </section>

          <section className="card space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Specifications</h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => set('specs', [...f.specs, { key: '', value: '' }])}>
                <Plus className="h-4 w-4" /> Add spec
              </Button>
            </div>
            {f.specs.map((s, k) => (
              <div key={k} className="flex items-center gap-3">
                <input className="input w-44" placeholder="e.g. Display" value={s.key} onChange={(e) => set('specs', f.specs.map((x, j) => (j === k ? { ...x, key: e.target.value } : x)))} aria-label="Spec name" />
                <input className="input flex-1" placeholder='e.g. 6.1" OLED, 120Hz' value={s.value} onChange={(e) => set('specs', f.specs.map((x, j) => (j === k ? { ...x, value: e.target.value } : x)))} aria-label="Spec value" />
                <button type="button" onClick={() => set('specs', f.specs.filter((_, j) => j !== k))} className="cursor-pointer p-1 text-slate-400 hover:text-rose-500" aria-label="Remove spec">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </section>
        </div>

        <div className="space-y-6">
          <section className="card space-y-4 p-6">
            <h2 className="font-semibold">Visibility</h2>
            <Checkbox label="Active (visible in store)" checked={f.isActive} onChange={(e) => set('isActive', e.target.checked)} />
            <Checkbox label="Featured on homepage" checked={f.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} />
          </section>
          <section className="card space-y-4 p-6">
            <h2 className="font-semibold">Organization</h2>
            <Select label="Category" name="categoryId" value={f.categoryId} onChange={(e) => set('categoryId', e.target.value)} error={errors.categoryId}>
              <option value="">Select category</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
            <Select label="Brand" name="brandId" value={f.brandId} onChange={(e) => set('brandId', e.target.value)} error={errors.brandId}>
              <option value="">Select brand</option>
              {brands?.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </Select>
            <p className="text-xs text-slate-500">
              Need a new one? <Link to="/admin/categories" className="font-semibold text-electric-600 hover:underline dark:text-electric-400">Manage categories & brands</Link>
            </p>
          </section>
          <section className="card space-y-4 p-6">
            <h2 className="font-semibold">Pricing</h2>
            <Input label="Price (USD)" name="price" type="number" min={0} step="0.01" value={f.price} onChange={(e) => set('price', e.target.value)} error={errors.price} />
            <Input label="Compare-at price" name="compareAtPrice" type="number" min={0} step="0.01" value={f.compareAtPrice} onChange={(e) => set('compareAtPrice', e.target.value)} error={errors.compareAtPrice} hint="Original price, shown struck through to indicate a discount" />
            {Number(f.compareAtPrice) > Number(f.price) && Number(f.price) > 0 && (
              <p className="rounded-xl bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {Math.round(((Number(f.compareAtPrice) - Number(f.price)) / Number(f.compareAtPrice)) * 100)}% discount
              </p>
            )}
          </section>
          <section className="card space-y-4 p-6">
            <h2 className="font-semibold">Inventory</h2>
            <Input label="SKU" name="sku" value={f.sku} onChange={(e) => set('sku', e.target.value.toUpperCase())} error={errors.sku} />
            <Input label="Stock quantity" name="stock" type="number" min={0} step="1" value={f.stock} onChange={(e) => set('stock', e.target.value)} error={errors.stock} hint={!isNew ? 'Changes are logged as stock movements' : undefined} />
            <Input label="Low stock alert at" name="lowStockAlert" type="number" min={0} step="1" value={f.lowStockAlert} onChange={(e) => set('lowStockAlert', e.target.value)} />
          </section>
        </div>
      </div>
    </form>
  );
}
