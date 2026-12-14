import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

export function ProgressRing({
  progress,
  size = 132,
  stroke = 7,
  children,
  className,
  trackClassName,
  indicatorClassName,
  rounded = true,
}: {
  progress: number
  size?: number
  stroke?: number
  children?: ReactNode
  className?: string
  trackClassName?: string
  indicatorClassName?: string
  rounded?: boolean
}) {
  const clamped = Math.min(1, Math.max(0, progress))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dash = circumference * clamped

  return (
    <div className={cn('relative grid place-items-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className={cn('stroke-white/[0.07]', trackClassName)}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={`${dash} ${circumference}`}
          strokeLinecap={rounded ? 'round' : 'butt'}
          className={cn('stroke-emerald-400 transition-[stroke-dasharray] duration-500 ease-linear', indicatorClassName)}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

export function ProgressBar({
  value,
  className,
  indicatorClassName,
  height = 'h-1.5',
}: {
  value: number
  className?: string
  indicatorClassName?: string
  height?: string
}) {
  const pct = Math.min(100, Math.max(0, value * 100))
  return (
    <div
      className={cn('w-full overflow-hidden rounded-full bg-white/[0.06]', height, className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
    >
      <div
        className={cn('h-full rounded-full bg-emerald-400 transition-[width] duration-500 ease-out', indicatorClassName)}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
