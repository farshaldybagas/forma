import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string
  title: ReactNode
  description?: string
  actions?: ReactNode
  className?: string
}) {
  return (
    <header className={cn('flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400/80">{eyebrow}</p>
        )}
        <h1 className="font-display text-[30px] font-semibold leading-[1.05] tracking-[-0.035em] text-chalk sm:text-[38px]">
          {title}
        </h1>
        {description && <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  )
}

export function Stat({
  label,
  value,
  suffix,
  hint,
  icon,
  className,
  dense = false,
}: {
  label: string
  value: ReactNode
  suffix?: string
  hint?: string
  icon?: ReactNode
  className?: string
  dense?: boolean
}) {
  return (
    <div className={cn('rounded-2xl border border-white/[0.06] bg-white/[0.025]', dense ? 'p-3' : 'p-4', className)}>
      <div className="flex items-center justify-between gap-2">
        <p
          className={cn(
            'font-bold uppercase tracking-[0.16em] text-faint',
            dense ? 'text-[8px] tracking-[0.1em]' : 'text-[9px]',
          )}
        >
          {label}
        </p>
        {icon && <span className="shrink-0 text-faint">{icon}</span>}
      </div>
      <p
        className={cn(
          'mt-2 font-display font-semibold leading-none tracking-[-0.03em] text-chalk',
          dense ? 'text-xl' : 'text-2xl',
        )}
      >
        {value}
        {suffix && <span className="ml-1 text-[11px] font-medium tracking-normal text-faint">{suffix}</span>}
      </p>
      {hint && <p className={cn('mt-1.5 text-faint', dense ? 'line-clamp-2 text-[9px] leading-snug' : 'text-[10px]')}>{hint}</p>}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/[0.09] bg-white/[0.015] px-6 py-12 text-center',
        className,
      )}
    >
      <span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/[0.06] bg-white/[0.03] text-muted">
        {icon}
      </span>
      <h3 className="mt-4 font-display text-lg font-semibold text-chalk">{title}</h3>
      <p className="mt-1.5 max-w-xs text-[12px] leading-relaxed text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
