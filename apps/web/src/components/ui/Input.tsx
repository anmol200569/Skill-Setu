import React from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  rightSlot?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', label, error, id, rightSlot, ...props }, ref) => {
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={id} className="block text-xs font-semibold text-foreground/85">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          <input
            id={id}
            type={type}
            ref={ref}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error && id ? `${id}-error` : undefined}
            className={cn(
              'flex h-10 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:border-transparent disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
              rightSlot && 'pr-10',
              error && 'border-red-500 focus:ring-red-500',
              className
            )}
            {...props}
          />
          {rightSlot && (
            <div className="absolute right-2.5 flex items-center">{rightSlot}</div>
          )}
        </div>
        {error && (
          <p id={id ? `${id}-error` : undefined} role="alert" className="text-xs text-red-600 dark:text-red-400 mt-1">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
