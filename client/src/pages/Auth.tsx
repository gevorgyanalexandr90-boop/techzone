import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { toast } from 'sonner';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { useSession } from '@/hooks/useSession';
import { api, ApiError, errorMessage } from '@/lib/api';
import type { User as TUser } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useAuth } from '@/store/auth';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function passwordIssues(p: string) {
  const issues: string[] = [];
  if (p.length < 8) issues.push('8+ characters');
  if (!/[A-Z]/.test(p)) issues.push('an uppercase letter');
  if (!/[a-z]/.test(p)) issues.push('a lowercase letter');
  if (!/[0-9]/.test(p)) issues.push('a number');
  return issues;
}

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-[calc(100vh-110px)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="grid-bg absolute inset-0 opacity-60" />
        <div className="absolute -right-32 -bottom-32 h-[480px] w-[480px] rounded-full bg-electric-500/30 blur-[120px]" />
        <Logo className="relative text-white" />
        <div className="relative">
          <h2 className="max-w-md text-4xl leading-tight font-bold">
            The future of tech, <span className="text-gradient">delivered.</span>
          </h2>
          <p className="mt-4 max-w-md text-slate-400">Track orders, save favourites, manage addresses and check out in seconds with a TECHZONE account.</p>
        </div>
        <p className="relative text-xs text-slate-500">© {new Date().getFullYear()} TECHZONE</p>
      </div>
      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-2 text-slate-500 dark:text-slate-400">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </motion.div>
      </div>
    </div>
  );
}

function PasswordInput(props: React.ComponentProps<typeof Input>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? 'text' : 'password'} icon={<Lock className="h-4 w-4" />} className="pr-11" />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute top-[38px] right-3 cursor-pointer p-1 text-slate-400 hover:text-slate-600" aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function Login() {
  const { signIn } = useSession();
  const token = useAuth((s) => s.token);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/';
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  if (token) return <Navigate to={from} replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!EMAIL.test(form.email)) errs.email = 'Enter a valid email address';
    if (!form.password) errs.password = 'Password is required';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      const res = await api.post<{ token: string; user: TUser }>('/auth/login', form);
      await signIn(res.data.token, res.data.user);
      toast.success(`Welcome back, ${res.data.user.firstName}!`);
      navigate(res.data.user.role === 'ADMIN' && from === '/' ? '/admin' : from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.errors) setErrors(err.errors);
      else setErrors({ form: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Sign in" subtitle="Welcome back! Enter your details to continue.">
      <form onSubmit={submit} className="space-y-5" noValidate>
        {errors.form && <p className="rounded-xl bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-600 dark:text-rose-400">{errors.form}</p>}
        <Input label="Email" name="email" type="email" autoComplete="email" icon={<Mail className="h-4 w-4" />} value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} error={errors.email} placeholder="you@example.com" />
        <PasswordInput label="Password" name="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} error={errors.password} placeholder="••••••••" />
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Sign in
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-slate-500">
        New to TECHZONE?{' '}
        <Link to="/register" state={location.state} className="font-semibold text-electric-600 hover:underline dark:text-electric-400">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export function Register() {
  const { signIn } = useSession();
  const token = useAuth((s) => s.token);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/';
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  if (token) return <Navigate to={from} replace />;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const issues = passwordIssues(form.password);
  const strength = 4 - issues.length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.firstName.trim()) errs.firstName = 'First name is required';
    if (!form.lastName.trim()) errs.lastName = 'Last name is required';
    if (!EMAIL.test(form.email)) errs.email = 'Enter a valid email address';
    if (issues.length) errs.password = `Password needs ${issues.join(', ')}`;
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      const { confirm: _c, ...body } = form;
      void _c;
      const res = await api.post<{ token: string; user: TUser }>('/auth/register', body);
      await signIn(res.data.token, res.data.user);
      toast.success('Account created — welcome to TECHZONE!');
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.errors) setErrors(err.errors);
      else setErrors({ form: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Create account" subtitle="Join TECHZONE for faster checkout and order tracking.">
      <form onSubmit={submit} className="space-y-5" noValidate>
        {errors.form && <p className="rounded-xl bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-600 dark:text-rose-400">{errors.form}</p>}
        <div className="grid grid-cols-2 gap-4">
          <Input label="First name" name="firstName" autoComplete="given-name" icon={<User className="h-4 w-4" />} value={form.firstName} onChange={set('firstName')} error={errors.firstName} />
          <Input label="Last name" name="lastName" autoComplete="family-name" value={form.lastName} onChange={set('lastName')} error={errors.lastName} />
        </div>
        <Input label="Email" name="email" type="email" autoComplete="email" icon={<Mail className="h-4 w-4" />} value={form.email} onChange={set('email')} error={errors.email} placeholder="you@example.com" />
        <div>
          <PasswordInput label="Password" name="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} />
          {form.password && (
            <div className="mt-2 flex gap-1.5">
              {[0, 1, 2, 3].map((k) => (
                <span key={k} className={cn('h-1 flex-1 rounded-full transition', k < strength ? (strength <= 2 ? 'bg-amber-500' : strength === 3 ? 'bg-electric-500' : 'bg-emerald-500') : 'bg-slate-200 dark:bg-white/10')} />
              ))}
            </div>
          )}
        </div>
        <PasswordInput label="Confirm password" name="confirm" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Create account
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" state={location.state} className="font-semibold text-electric-600 hover:underline dark:text-electric-400">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
