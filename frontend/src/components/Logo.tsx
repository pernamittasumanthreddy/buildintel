import React from 'react';
import { cn } from '@/utils/format';

interface LogoProps {
  inverted?: boolean;
  compact?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ inverted = false, compact = false, className }) => {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
          inverted
            ? 'border-offwhite/20 bg-offwhite/10 text-offwhite'
            : 'border-charcoal/15 bg-charcoal text-offwhite'
        )}
      >
        <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none" aria-hidden="true">
          <path d="M5 23V9l7-4v18" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M12 12h11v11" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M4 23h20" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          <rect x="15.5" y="15.5" width="4" height="4" fill="#E97835" />
          <path d="M16 9h5" stroke="#E97835" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-none">
          <div
            className={cn(
              'font-display text-[17px] font-extrabold tracking-tight',
              inverted ? 'text-offwhite' : 'text-charcoal'
            )}
          >
            Build<span className="text-safety">Intel</span>
          </div>
          <div
            className={cn(
              'mt-0.5 text-[10px] font-medium uppercase tracking-[0.16em]',
              inverted ? 'text-offwhite/60' : 'text-concrete-dark'
            )}
          >
            Project Intelligence
          </div>
        </div>
      )}
    </div>
  );
};
