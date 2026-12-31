import * as React from 'react';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-[14px] border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] text-[#1f1b16] shadow-[0_1px_3px_rgba(31,27,22,0.05)]',
        className
      )}
      {...props}
    />
  );
}
