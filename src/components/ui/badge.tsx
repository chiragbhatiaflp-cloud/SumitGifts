import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-0.5 text-xs font-medium leading-tight',
  {
    variants: {
      variant: {
        default: 'border-[rgba(180,83,42,0.22)] bg-[#f6e7df] text-[#6e2d13]',
        success: 'border-[rgba(22,121,76,0.22)] bg-[#e4f2eb] text-[#124d32]',
        danger: 'border-[rgba(194,59,59,0.24)] bg-[#fbe9e9] text-[#7a1f1f]',
        neutral: 'border-[rgba(31,27,22,0.12)] bg-[#efe9df] text-[#5e554a]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
