import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-sm font-medium transition-[transform,background-color,border-color,box-shadow,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b4532a] cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-[#b4532a] text-[#fdfbf7] border border-[#b4532a] shadow-xs hover:bg-[#9a4320] hover:border-[#9a4320]',
        secondary:
          'bg-[#fdfbf7] text-[#1f1b16] border border-[rgba(31,27,22,0.14)] shadow-xs hover:bg-[#efe9df]',
        ink: 'bg-[#1f1b16] text-[#fdfbf7] border border-[#1f1b16] shadow-xs hover:bg-[#332d25]',
        success:
          'bg-[#16794c] text-[#fdfbf7] border border-[#16794c] shadow-xs hover:bg-[#12623d]',
        ghost: 'hover:bg-[#efe9df] text-[#1f1b16]',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8.5 rounded-[8px] px-3 text-xs',
        lg: 'h-11.5 px-6 text-[15px]',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
