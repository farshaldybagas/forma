import { Minus, Plus } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

interface StepperProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  label?: string
  suffix?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
  decrementLabel?: string
  incrementLabel?: string
}

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  label,
  suffix,
  size = 'md',
  className,
  decrementLabel = 'Decrease',
  incrementLabel = 'Increase',
}: StepperProps) {
  const decrement = () => onChange(Math.max(min, value - step))
  const increment = () => onChange(Math.min(max, value + step))

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <button
        type="button"
        onClick={decrement}
        disabled={value <= min}
        aria-label={decrementLabel}
        className={cn(
          'grid place-items-center rounded-2xl border border-white/[0.08] bg-white/[0.04] text-chalk transition',
          'hover:border-emerald-500/30 hover:bg-emerald-500/10 active:scale-95 disabled:opacity-25',
          size === 'sm' && 'h-9 w-9 rounded-xl',
          size === 'md' && 'h-12 w-12',
          size === 'lg' && 'h-14 w-14 rounded-[18px]',
        )}
      >
        <Minus className={cn(size === 'lg' ? 'h-5 w-5' : 'h-4 w-4')} />
      </button>
      <div className="min-w-[68px] text-center">
        <div
          className={cn(
            'tabular font-display font-semibold leading-none text-chalk',
            size === 'sm' && 'text-xl',
            size === 'md' && 'text-3xl',
            size === 'lg' && 'text-5xl',
          )}
          aria-live="polite"
        >
          {value}
          {suffix && (
            <span className={cn('ml-1 font-sans font-medium text-faint', size === 'lg' ? 'text-sm' : 'text-[10px]')}>
              {suffix}
            </span>
          )}
        </div>
        {label && <p className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-faint">{label}</p>}
      </div>
      <button
        type="button"
        onClick={increment}
        disabled={value >= max}
        aria-label={incrementLabel}
        className={cn(
          'grid place-items-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-300 transition',
          'hover:border-emerald-400/50 hover:bg-emerald-500/20 active:scale-95 disabled:opacity-25',
          size === 'sm' && 'h-9 w-9 rounded-xl',
          size === 'md' && 'h-12 w-12',
          size === 'lg' && 'h-14 w-14 rounded-[18px]',
        )}
      >
        <Plus className={cn(size === 'lg' ? 'h-5 w-5' : 'h-4 w-4')} />
      </button>
    </div>
  )
}
