import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff, Shield } from 'lucide-react';
import authImg from '@/assets/auth-construction.jpg';
import { Logo } from '@/components/Logo';
import { Button, Field, inputCls } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { getErrorMessage } from '@/services/api';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type FormValues = z.infer<typeof schema>;

const DEMO_ROLES = [
  { label: 'Super Admin', email: 'admin@buildintel.io', color: 'border-charcoal text-charcoal' },
  { label: 'Project Manager', email: 'pm@buildintel.io', color: 'border-safety/50 text-safety-700' },
  { label: 'Site Engineer', email: 'engineer@buildintel.io', color: 'border-forest/50 text-forest-700' },
  { label: 'Inventory Mgr', email: 'inventory@buildintel.io', color: 'border-charcoal/30 text-charcoal-600' },
  { label: 'Contractor', email: 'contractor@buildintel.io', color: 'border-charcoal/30 text-charcoal-600' },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: FormValues) => {
    setApiError('');
    setLoading(true);
    try {
      await login(values.email, values.password);
      navigate('/dashboard');
    } catch (err) {
      setApiError(getErrorMessage(err, 'Invalid credentials. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (email: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', 'BuildIntel@2026', { shouldValidate: true });
  };

  return (
    <div className="grid min-h-screen bg-offwhite lg:grid-cols-2">
      {/* Left: Form */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>
          <Link to="/" className="text-xs font-semibold text-charcoal-400 hover:text-charcoal">
            ← Back to Home
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mx-auto my-10 w-full max-w-md"
        >
          <div className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-safety-600">
            Workspace Access
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-charcoal">
            Sign in to BuildIntel
          </h1>
          <p className="mt-2 text-sm text-charcoal-400">
            Access your role-based project dashboard, site operations, and ML forecasting suite.
          </p>

          {apiError && (
            <div role="alert" aria-live="polite" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4">
            <Field label="Work Email" error={errors.email?.message}>
              <input
                type="email"
                placeholder="name@company.com"
                autoComplete="email"
                className={inputCls}
                {...register('email')}
              />
            </Field>

            <Field label="Password" error={errors.password?.message}>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className={`${inputCls} pr-10`}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-300 hover:text-charcoal"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>

            <Button type="submit" variant="accent" size="lg" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>

          {/* Seeded Role Quick-Fill */}
          <div className="mt-7 rounded-xl border border-charcoal/10 bg-white p-4">
            <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-charcoal-500">
              <Shield className="h-3.5 w-3.5 text-forest" />
              Demo Role Accounts (Password: <code className="font-mono text-charcoal">BuildIntel@2026</code>)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ROLES.map((r) => (
                <button
                  key={r.email}
                  type="button"
                  onClick={() => quickFill(r.email)}
                  className={`rounded-md border bg-offwhite-50 px-2.5 py-1 text-[11px] font-semibold transition-colors hover:bg-offwhite-200 ${r.color}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-charcoal-400">
            New to BuildIntel?{' '}
            <Link to="/register" className="font-semibold text-safety-600 hover:underline">
              Create a company account
            </Link>
          </p>
        </motion.div>

        <div className="text-xs text-concrete-dark">
          JWT-secured authentication • Role-based access control • Local ML engine
        </div>
      </div>

      {/* Right: Architectural Photography */}
      <div className="relative hidden overflow-hidden bg-charcoal-950 lg:block">
        <img
          src={authImg}
          alt="Steel and concrete tower under construction with crane"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/90 via-charcoal-950/35 to-charcoal-950/20" />
        <div className="absolute bottom-10 left-10 right-10 text-offwhite">
          <div className="mb-3 h-1 w-12 bg-safety" />
          <p className="font-display text-2xl font-bold leading-snug">
            Precision oversight across every floor, schedule milestone, and budget line.
          </p>
          <p className="mt-2 text-sm text-offwhite/70">
            Monitor live expenditure, detect material shortages early, and forecast cost or schedule risk locally.
          </p>
        </div>
      </div>
    </div>
  );
};
