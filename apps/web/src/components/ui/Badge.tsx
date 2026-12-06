import React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'critical' | 'high' | 'medium' | 'low' | 'success' | 'outline' | 'neutral';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const variants = {
    default: 'bg-[#C2410C]/10 text-[#9A3412] dark:text-orange-300 border-[#C2410C]/25',
    critical: 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/25',
    high: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/25',
    medium: 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25',
    low: 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-500/25',
    success: 'bg-green-500/10 text-green-800 dark:text-green-300 border-green-500/25',
    outline: 'border-border text-foreground bg-card/60',
    neutral: 'bg-secondary text-secondary-foreground border-border'
  };

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
