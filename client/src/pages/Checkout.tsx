import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banknote, Building2, Check, CreditCard, Lock, ShoppingBag, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { AddressFields, emptyAddress, validateAddress } from '@/components/forms/AddressFields';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { Checkbox, Input, Textarea } from '@/components/ui/Field';
import { ProductImage } from '@/components/ui/Misc';
import { useApi } from '@/hooks/useApi';
import { api, ApiError, errorMessage } from '@/lib/api';
import type { Address, Order, PaymentMethod, ShippingAddress } from '@/lib/types';
import { cn, formatPrice } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { OrderSummary } from './Cart';

const METHODS: { value: PaymentMethod; label: string; desc: string; icon: typeof CreditCard }[] = [
  { value: 'CARD', label: 'Credit / Debit card', desc: 'Our team sends you a secure card payment link to confirm the order', icon: CreditCard },
  { value: 'PAYPAL', label: 'PayPal', desc: 'Our team sends a PayPal payment request to your email', icon: Wallet },
  { value: 'BANK_TRANSFER', label: 'Bank transfer', desc: 'Bank details are shown after you place the order', icon: Building2 },
  { value: 'CASH_ON_DELIVERY', label: 'Cash on delivery', desc: 'Pay the courier when your order arrives', icon: Banknote },
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[+0-9 ()-]{6,20}$/;

export default function Checkout() {
  const user = useAuth((s) => s.user)!;
  const { cart, refresh } = useCart();
  const navigate = useNavigate();
  const { data: addresses } = useApi<Address[]>('/users/me/addresses');

  const [contact, setContact] = useState({ name: `${user.firstName} ${user.lastName}`, email: user.email, phone: user.phone ?? '' });
  const [selected, setSelected] = useState<string | 'new'>('new');
  const [address, setAddress] = useState<ShippingAddress>({ ...emptyAddress, fullName: `${user.firstName} ${user.lastName}`, phone: user.phone ?? '' });
  const [saveAddress, setSaveAddress] = useState(true);
  const [method, setMethod] = useState<PaymentMethod>('CARD');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const def = addresses?.find((a) => a.isDefault) ?? addresses?.[0];
    if (def) setSelected(def.id);
  }, [addresses]);

  const blocked = cart.items.some((l) => !l.isAvailable);

  if (!cart.items.length)
    return (
      <div className="container-tz py-16">
        <EmptyState icon={<ShoppingBag />} title="Nothing to check out" description="Your cart is empty." action={<Button onClick={() => navigate('/shop')}>Browse products</Button>} />
      </div>
    );

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (contact.name.trim().length < 2) errs.customerName = 'Full name is required';
    if (!EMAIL.test(contact.email.trim())) errs.customerEmail = 'Enter a valid email';
    if (!PHONE.test(contact.phone.trim())) errs.customerPhone = 'Enter a valid phone number';

    let shipping: ShippingAddress;
    if (selected === 'new') {
      Object.assign(errs, validateAddress(address));
      shipping = address;
    } else {
      const a = addresses!.find((x) => x.id === selected)!;
      shipping = { fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2, city: a.city, state: a.state, postalCode: a.postalCode, country: a.country };
    }
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error('Please fix the highlighted fields');
      document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setPlacing(true);
    try {
      const res = await api.post<Order>('/orders', {
        customerName: contact.name.trim(),
        customerEmail: contact.email.trim(),
        customerPhone: contact.phone.trim(),
        shippingAddress: shipping,
        paymentMethod: method,
        notes: notes.trim() || null,
        saveAddress: selected === 'new' && saveAddress,
      });
      await refresh();
      navigate(`/order-confirmation/${res.data.id}`, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        const mapped: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.errors)) mapped[k.replace('shippingAddress.', '')] = v;
        setErrors(mapped);
      }
      toast.error(errorMessage(err));
      refresh();
    } finally {
      setPlacing(false);
    }
  };

  const step = (n: number, title: string) => (
    <h2 className="flex items-center gap-3 text-lg font-semibold">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-electric-500 text-xs font-bold text-white">{n}</span>
      {title}
    </h2>
  );

  return (
    <div className="container-tz py-10">
      <h1 className="text-3xl font-bold">Checkout</h1>
      <form onSubmit={placeOrder} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <section className="card space-y-5 p-6">
            {step(1, 'Contact information')}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input label="Full name" name="customerName" autoComplete="name" value={contact.name} onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))} error={errors.customerName} />
              </div>
              <Input label="Email" name="customerEmail" type="email" autoComplete="email" value={contact.email} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} error={errors.customerEmail} />
              <Input label="Phone" name="customerPhone" type="tel" autoComplete="tel" value={contact.phone} onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))} error={errors.customerPhone} placeholder="+1 555 0100" />
            </div>
          </section>

          <section className="card space-y-5 p-6">
            {step(2, 'Delivery address')}
            {!!addresses?.length && (
              <div className="grid gap-3 sm:grid-cols-2">
                {addresses.map((a) => (
                  <button
                    type="button"
                    key={a.id}
                    onClick={() => setSelected(a.id)}
                    className={cn('relative cursor-pointer rounded-2xl border-2 p-4 text-left text-sm transition', selected === a.id ? 'border-electric-500 bg-electric-500/5' : 'border-slate-200 hover:border-slate-300 dark:border-white/10')}
                  >
                    {selected === a.id && <Check className="absolute top-4 right-4 h-4 w-4 text-electric-500" />}
                    <p className="font-semibold">{a.label}</p>
                    <p className="mt-1 text-slate-500">
                      {a.fullName}, {a.line1}
                      {a.line2 ? `, ${a.line2}` : ''}, {a.city} {a.postalCode}, {a.country}
                    </p>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSelected('new')}
                  className={cn('cursor-pointer rounded-2xl border-2 border-dashed p-4 text-sm font-semibold transition', selected === 'new' ? 'border-electric-500 text-electric-600 dark:text-electric-400' : 'border-slate-300 text-slate-500 hover:border-slate-400 dark:border-white/15')}
                >
                  + Use a new address
                </button>
              </div>
            )}
            {selected === 'new' && (
              <>
                <AddressFields value={address} onChange={setAddress} errors={errors} />
                <Checkbox label="Save this address to my account" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
              </>
            )}
          </section>

          <section className="card space-y-5 p-6">
            {step(3, 'Payment method')}
            <div className="grid gap-3 sm:grid-cols-2">
              {METHODS.map(({ value, label, desc, icon: Icon }) => (
                <label key={value} className={cn('flex cursor-pointer gap-3 rounded-2xl border-2 p-4 transition', method === value ? 'border-electric-500 bg-electric-500/5' : 'border-slate-200 hover:border-slate-300 dark:border-white/10')}>
                  <input type="radio" name="payment" value={value} checked={method === value} onChange={() => setMethod(value)} className="mt-1 accent-electric-500" />
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      <Icon className="h-4 w-4 text-electric-500" /> {label}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{desc}</p>
                  </div>
                </label>
              ))}
            </div>
            <p className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-white/5">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              TECHZONE never asks for or stores card numbers on this site. Your payment is recorded as pending and confirmed by our team before dispatch.
            </p>
            <Textarea label="Order notes (optional)" name="notes" value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery instructions, gate code, etc." rows={3} />
          </section>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <OrderSummary cart={cart}>
            <ul className="mt-5 max-h-72 space-y-4 overflow-y-auto border-t border-slate-100 pt-5 dark:border-white/5">
              {cart.items.map((l) => (
                <li key={l.id} className="flex items-center gap-3">
                  <div className="relative">
                    <ProductImage src={l.product.images[0]} alt={l.product.name} className="h-14 w-14 rounded-xl" />
                    <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink-950 px-1 text-[10px] font-bold text-white dark:bg-white dark:text-ink-950">{l.quantity}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{l.product.name}</p>
                    <p className="text-xs text-slate-500">{[l.color, l.storage].filter(Boolean).join(' · ')}</p>
                    {!l.isAvailable && <p className="text-xs text-rose-500">Only {l.available} available</p>}
                  </div>
                  <span className="text-sm font-semibold">{formatPrice(l.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <Button type="submit" size="lg" className="mt-6 w-full" loading={placing} disabled={blocked}>
              <Lock className="h-4 w-4" /> Place order · {formatPrice(cart.total)}
            </Button>
            {blocked && (
              <p className="mt-2 text-center text-xs text-rose-500">
                Some items are out of stock. <Link to="/cart" className="underline">Update your cart</Link>.
              </p>
            )}
          </OrderSummary>
        </div>
      </form>
    </div>
  );
}
