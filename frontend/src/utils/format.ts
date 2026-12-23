export function formatCurrency(value: number | string | null | undefined, compact = false): string {
  const num = Number(value || 0);
  if (compact) {
    if (Math.abs(num) >= 1_000_000) return `$${(num / 1_000_000).toFixed(2)}M`;
    if (Math.abs(num) >= 1_000) return `$${(num / 1_000).toFixed(1)}K`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatNumber(value: number | string | null | undefined): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(Number(value || 0));
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function statusColor(status: string): string {
  const s = (status || '').toLowerCase();
  if (['completed', 'done', 'paid', 'available', 'low', 'resolved', 'closed', 'success', 'active'].includes(s)) {
    return 'bg-forest-50 text-forest-700 border-forest-200';
  }
  if (['in_progress', 'assigned', 'in_use', 'medium', 'planning', 'review', 'info'].includes(s)) {
    return 'bg-charcoal-50 text-charcoal-700 border-charcoal-200';
  }
  if (['delayed', 'high', 'critical', 'blocked', 'maintenance', 'warning', 'overdue', 'on_hold'].includes(s)) {
    return 'bg-safety-50 text-safety-700 border-safety-200';
  }
  return 'bg-offwhite-300 text-charcoal-600 border-charcoal-200';
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
