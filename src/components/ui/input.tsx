import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'flex h-10 w-full rounded-[10px] border border-[rgba(31,27,22,0.2)] bg-[#fdfbf7] px-3.5 py-2 text-sm text-[#1f1b16] placeholder:text-[#7b7266] transition-[border-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:border-[#b4532a] focus-visible:ring-3 focus-visible:ring-[#f6e7df] disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';
