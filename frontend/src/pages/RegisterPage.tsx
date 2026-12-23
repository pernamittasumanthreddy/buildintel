import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import authImg from '@/assets/auth-construction.jpg';
import { Logo } from '@/components/Logo';
import { Button, Field, inputCls } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { getErrorMessage } from '@/services/api';

const schema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().optional(),
  company_name: z.string().min(2, 'Company name is required'),
  email: z.string().email('Enter a valid email address'),
  role: z.enum(['project_manager', 'site_engineer', 'inventory_manager', 'contractor']),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type FormValues = z.infer<typeof schema>;

export const RegisterPage: React.FC = () => {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'project_manager' },
  });

  const onSubmit = async (values: FormValues) => {
    setApiError('');
    setLoading(true);
    try {
      await registerUser({
        first_name: values.first_name,
        last_name: values.last_name || '',
        company_name: values.company_name,
        email: values.email,
        role: values.role,
        password: values.password,
      });
      navigate('/dashboard');
    } catch (err) {
      setApiError(getErrorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-offwhite lg:grid-cols-2">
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
          className="mx-auto my-8 w-full max-w-md"
        >
          <div className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-safety-600">
            Get Started
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-charcoal">
            Create your workspace
          </h1>
          <p className="mt-2 text-sm text-charcoal-400">
            Register your construction company and launch project intelligence in seconds.
          </p>

          {apiError && (
            <div role="alert" aria-live="polite" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="First Name" error={errors.first_name?.message}>
                <input className={inputCls} placeholder="Alex" {...register('first_name')} />
              </Field>
              <Field label="Last Name" error={errors.last_name?.message}>
                <input className={inputCls} placeholder="Rivera" {...register('last_name')} />
              </Field>
            </div>

            <Field label="Company / Organization" error={errors.company_name?.message}>
              <input className={inputCls} placeholder="Summit Builders LLC" {...register('company_name')} />
            </Field>

            <Field label="Work Email" error={errors.email?.message}>
              <input type="email" autoComplete="email" className={inputCls} placeholder="alex@summitbuilders.com" {...register('email')} />
            </Field>

            <Field label="Role" error={errors.role?.message}>
              <select className={inputCls} {...register('role')}>
                <option value="project_manager">Project Manager</option>
                <option value="site_engineer">Site Engineer</option>
                <option value="inventory_manager">Inventory Manager</option>
                <option value="contractor">Contractor</option>
              </select>
            </Field>

            <Field label="Password" error={errors.password?.message}>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`${inputCls} pr-10`}
                  placeholder="Minimum 8 characters"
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
              {loading ? 'Creating workspace...' : 'Create Account'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-charcoal-400">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-safety-600 hover:underline">
              Sign in
            </Link>
          </p>
        </motion.div>

        <div className="text-xs text-concrete-dark">
          Organization data is strictly isolated per company account.
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-charcoal-950 lg:block">
        <img src={authImg} alt="High-rise structural construction" className="h-full w-full object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/90 via-charcoal-950/35 to-charcoal-950/20" />
        <div className="absolute bottom-10 left-10 right-10 text-offwhite">
          <div className="mb-3 h-1 w-12 bg-safety" />
          <p className="font-display text-2xl font-bold leading-snug">
            Built for teams that measure progress in steel, concrete, and margins.
          </p>
        </div>
      </div>
    </div>
  );
};
