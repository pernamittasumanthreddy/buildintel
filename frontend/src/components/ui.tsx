import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn, statusColor } from '@/utils/format';

export const PageHeader: React.FC<{
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ eyebrow, title, subtitle, actions }) => (
  <div className="mb-7 flex flex-col gap-4 border-b border-charcoal/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
    <div>
      {eyebrow && (
        <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-safety-600">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-safety" />
          {eyebrow}
        </div>
      )}
      <h1 className="font-display text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
        {title}
      </h1>
      {subtitle && <p className="mt-1 max-w-2xl text-sm text-charcoal-400">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);

export const StatusBadge: React.FC<{ status: string; label?: string; className?: string }> = ({
  status,
  label,
  className,
}) => (
  <span
    className={cn(
      'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize tracking-wide',
      statusColor(status),
      className
    )}
  >
    {label || (status || '').replace(/_/g, ' ')}
  </span>
);

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
  }
> = ({ variant = 'primary', size = 'md', className, children, ...props }) => {
  const variants = {
    primary: 'bg-charcoal text-offwhite hover:bg-charcoal-700 border border-charcoal',
    secondary: 'bg-white text-charcoal border border-charcoal/15 hover:bg-offwhite-200 hover:border-charcoal/25',
    accent: 'bg-safety text-white border border-safety hover:bg-safety-600',
    ghost: 'bg-transparent text-charcoal-500 hover:bg-charcoal/5 hover:text-charcoal border border-transparent',
    danger: 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs gap-1.5',
    md: 'px-4 py-2 text-sm gap-2',
    lg: 'px-6 py-3 text-sm gap-2.5',
  };
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-semibold transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-safety/40 disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </button>
  );
};

export const AnimatedCounter: React.FC<{
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}> = ({ value, prefix = '', suffix = '', decimals = 0 }) => {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const duration = 550;
    const from = display;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(from + (value - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(display);

  return (
    <span className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

export const MetricTile: React.FC<{
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: React.ReactNode;
  accent?: 'default' | 'safety' | 'forest';
}> = ({ label, value, hint, icon, accent = 'default' }) => {
  const borderAccent =
    accent === 'safety'
      ? 'border-l-2 border-l-safety'
      : accent === 'forest'
        ? 'border-l-2 border-l-forest'
        : 'border-l-2 border-l-charcoal/20';

  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-xl border border-charcoal/10 bg-white p-5 shadow-card transition-shadow hover:shadow-card-hover',
        borderAccent
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.1em] text-charcoal-400">
          {label}
        </span>
        {icon && <div className="text-charcoal-300">{icon}</div>}
      </div>
      <div className="mt-3 font-display text-2xl font-bold text-charcoal tabular-nums sm:text-[26px]">
        {value}
      </div>
      {hint && <div className="mt-1.5 text-xs text-charcoal-400">{hint}</div>}
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, onClose, title, subtitle, children, maxWidth = 'max-w-2xl' }) => (
  <AnimatePresence>
    {open && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-charcoal-950/55 backdrop-blur-[2px]"
        />
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.18 }}
          className={cn(
            'relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-charcoal/15 bg-offwhite-50 shadow-elevated',
            maxWidth
          )}
        >
          <div className="flex items-start justify-between border-b border-charcoal/10 px-6 py-4">
            <div>
              <h2 className="font-display text-lg font-bold text-charcoal">{title}</h2>
              {subtitle && <p className="mt-0.5 text-xs text-charcoal-400">{subtitle}</p>}
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-charcoal-400 transition-colors hover:bg-charcoal/5 hover:text-charcoal"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-charcoal/20 bg-white/60 px-6 py-14 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-offwhite-300 text-charcoal-500">
      {icon}
    </div>
    <h3 className="font-display text-base font-bold text-charcoal">{title}</h3>
    <p className="mt-1 max-w-sm text-sm text-charcoal-400">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const Field: React.FC<{ label: string; error?: string; children: React.ReactNode }> = ({
  label,
  error,
  children,
}) => (
  <label className="block">
    <span className="mb-1.5 block text-xs font-semibold text-charcoal-600">{label}</span>
    {children}
    {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
  </label>
);

export const inputCls =
  'w-full rounded-lg border border-charcoal/15 bg-white px-3 py-2 text-sm text-charcoal placeholder:text-charcoal-300 transition-colors focus:border-safety focus:outline-none focus:ring-2 focus:ring-safety/20';

export const ProgressBar: React.FC<{ value: number; className?: string; color?: string }> = ({
  value,
  className,
  color = 'bg-forest',
}) => {
  const clamped = Math.min(100, Math.max(0, Number(value || 0)));
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-charcoal/10', className)}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className={cn('h-full rounded-full', color)}
      />
    </div>
  );
};
