import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'quiet'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'icon-lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  icon?: ReactNode
  trailing?: ReactNode
  fullWidth?: boolean
}

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-emerald-400 text-emerald-950 shadow-[0_10px_30px_-12px_rgba(16,185,129,0.7)] hover:bg-emerald-300 active:bg-emerald-500 border border-emerald-300/40',
  secondary:
    'bg-elevated text-chalk border border-line hover:border-emerald-500/40 hover:bg-raised active:bg-panel',
  ghost: 'text-muted hover:text-chalk hover:bg-white/5 active:bg-white/10',
  outline:
    'border border-emerald-500/30 text-emerald-300 hover:border-emerald-400/60 hover:bg-emerald-500/10',
  danger: 'bg-red-500/10 text-red-300 border border-red-500/25 hover:bg-red-500/20',
  quiet: 'bg-white/[0.035] text-chalk/90 border border-white/[0.06] hover:bg-white/[0.07]',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-[12px] gap-1.5 rounded-xl',
  md: 'h-11 px-4 text-[13px] gap-2 rounded-2xl',
  lg: 'h-14 px-6 text-[15px] gap-2.5 rounded-2xl',
  icon: 'h-10 w-10 rounded-xl',
  'icon-lg': 'h-12 w-12 rounded-2xl',
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  trailing,
  fullWidth,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center font-semibold tracking-[-0.01em] transition-all duration-200',
        'disabled:pointer-events-none disabled:opacity-40',
        'active:scale-[0.985]',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
      {trailing}
    </button>
  )
}
