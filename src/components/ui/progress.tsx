import * as React from 'react'
import * as ProgressPrimitive from '@radix-ui/react-progress'
import { cn } from '../../lib/utils'

export const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & { color?: string }
>(({ className, value, color, ...props }, ref) => (
  <ProgressPrimitive.Root ref={ref} value={value} className={cn('relative w-full overflow-hidden rounded-full bg-line', className)} {...props}>
    <ProgressPrimitive.Indicator
      className="h-full rounded-full transition-[width] duration-500 ease-out"
      style={{ width: `${value ?? 0}%`, background: color ?? 'var(--color-primary)' }}
    />
  </ProgressPrimitive.Root>
))
Progress.displayName = 'Progress'
