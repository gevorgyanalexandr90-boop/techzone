import { useState } from 'react';
import { Heart, Package, Star } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { useApi } from '@/hooks/useApi';
import { api, ApiError, errorMessage } from '@/lib/api';
import type { User } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { passwordIssues } from '../Auth';

type Me = User & { _count: { orders: number; wishlist: number; reviews: number } };

export default function Profile() {
  const { user, setUser } = useAuth();
  const { data: me } = useApi<Me>('/users/me');
  const [form, setForm] = useState({ firstName: user!.firstName, lastName: user!.lastName, phone: user!.phone ?? '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [pwSaving, setPwSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.firstName.trim()) errs.firstName = 'First name is required';
    if (!form.lastName.trim()) errs.lastName = 'Last name is required';
    if (form.phone && !/^[+0-9 ()-]{6,20}$/.test(form.phone)) errs.phone = 'Enter a valid phone number';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const res = await api.patch<User>('/users/me', form);
      setUser(res.data);
      toast.success('Profile updated');
    } catch (err) {
      if (err instanceof ApiError && err.errors) setErrors(err.errors);
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!pw.currentPassword) errs.currentPassword = 'Current password is required';
    const issues = passwordIssues(pw.newPassword);
    if (issues.length) errs.newPassword = `Password needs ${issues.join(', ')}`;
    if (pw.confirm !== pw.newPassword) errs.confirm = 'Passwords do not match';
    setPwErrors(errs);
    if (Object.keys(errs).length) return;
    setPwSaving(true);
    try {
      await api.patch('/users/me/password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed');
    } catch (err) {
      if (err instanceof ApiError && err.errors) setPwErrors(err.errors);
      else setPwErrors({ currentPassword: errorMessage(err) });
    } finally {
      setPwSaving(false);
    }
  };

  const stats = [
    { icon: Package, label: 'Orders', value: me?._count.orders },
    { icon: Heart, label: 'Wishlist', value: me?._count.wishlist },
    { icon: Star, label: 'Reviews', value: me?._count.reviews },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3">
        {stats.map(({ icon: Icon, label, value }) => (
          <div key={label} className="card p-5">
            <Icon className="h-5 w-5 text-electric-500" />
            <p className="mt-3 font-display text-2xl font-bold">{value ?? '–'}</p>
            <p className="text-xs text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      <form onSubmit={save} className="card space-y-5 p-6" noValidate>
        <div>
          <h2 className="text-lg font-semibold">Personal information</h2>
          <p className="text-sm text-slate-500">Member since {formatDate(user!.createdAt, { month: 'long', year: 'numeric' })}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="First name" name="firstName" value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} error={errors.firstName} />
          <Input label="Last name" name="lastName" value={form.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} error={errors.lastName} />
          <Input label="Email" name="email" value={user!.email} disabled hint="Contact support to change your email." />
          <Input label="Phone" name="phone" type="tel" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} error={errors.phone} placeholder="+1 555 0100" />
        </div>
        <Button type="submit" loading={saving}>
          Save changes
        </Button>
      </form>

      <form onSubmit={changePassword} className="card space-y-5 p-6" noValidate>
        <h2 className="text-lg font-semibold">Change password</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Current password" type="password" name="currentPassword" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))} error={pwErrors.currentPassword} />
          <Input label="New password" type="password" name="newPassword" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))} error={pwErrors.newPassword} />
          <Input label="Confirm new password" type="password" name="confirm" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} error={pwErrors.confirm} />
        </div>
        <Button type="submit" variant="dark" loading={pwSaving}>
          Update password
        </Button>
      </form>
    </div>
  );
}
