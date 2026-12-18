import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

export const badgeVariants = cva('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium ring-1 ring-inset', {
  variants: {
    tone: {
      green: 'bg-finance-tint text-finance-ink ring-finance-line',
      blue: 'bg-rental-tint text-rental-ink ring-rental-line',
      indigo: 'bg-primary-tint text-primary-strong ring-primary-line',
      amber: 'bg-workshop-tint text-workshop-ink ring-workshop-line',
      red: 'bg-alert-tint text-alert-ink ring-alert-line',
      grey: 'bg-line text-muted ring-line',
      slate: 'bg-slate-tint text-slate ring-slate-line',
      violet: 'bg-fleet-tint text-fleet-ink ring-fleet-line',
    },
  },
  defaultVariants: { tone: 'grey' },
})

export function Badge({ className, tone, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />
}
