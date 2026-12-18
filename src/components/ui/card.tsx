import * as React from 'react'
import { cn } from '../../lib/utils'

export const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('rounded-[22px] border border-line/70 bg-card shadow-[var(--shadow-soft)]', className)} {...props} />
))
Card.displayName = 'Card'
