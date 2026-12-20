import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

export const buttonVariants = cva(
  'inline-flex max-w-full shrink-0 items-center justify-center gap-2 rounded-xl text-center leading-tight max-sm:whitespace-normal sm:whitespace-nowrap font-medium transition-[background-color,color,transform,box-shadow] duration-150 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-white shadow-sm shadow-primary/25 hover:bg-primary-strong',
        secondary: 'border border-border bg-card text-ink hover:bg-page',
        ghost: 'text-ink hover:bg-page',
        danger: 'border border-alert-line bg-card text-alert hover:bg-alert-tint',
        success: 'bg-finance text-white hover:bg-finance-ink',
      },
      size: { sm: 'h-8 px-3 text-[12px] max-sm:h-auto max-sm:min-h-8 max-sm:py-1', md: 'h-10 px-4 text-[14px] max-sm:h-auto max-sm:min-h-10 max-sm:py-1.5', lg: 'h-12 px-5 text-[15px] max-sm:h-auto max-sm:min-h-12 max-sm:py-2' },
    },
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
)

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button'
  return <Comp ref={ref} data-variant={variant ?? 'secondary'} className={cn(buttonVariants({ variant, size }), className)} {...props} />
})
Button.displayName = 'Button'
