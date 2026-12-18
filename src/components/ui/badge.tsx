import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
  {
    variants: {
      variant: {
        default: 'bg-slate-100 text-slate-700',
        emerald: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70',
        blue: 'bg-blue-50 text-blue-700 border border-blue-200/70',
        amber: 'bg-amber-50 text-amber-700 border border-amber-200/70',
        rose: 'bg-rose-50 text-rose-700 border border-rose-200/70',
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
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
