import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: 'neutral' | 'emerald' | 'sky' | 'amber' | 'red'
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.13em]',
        tone === 'neutral' && 'border-white/[0.08] bg-white/[0.04] text-muted',
        tone === 'emerald' && 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300',
        tone === 'sky' && 'border-sky-400/20 bg-sky-400/10 text-sky-300',
        tone === 'amber' && 'border-amber-400/20 bg-amber-400/10 text-amber-300',
        tone === 'red' && 'border-red-400/20 bg-red-400/10 text-red-300',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('text-[10px] font-bold uppercase tracking-[0.18em] text-faint', className)}>
      {children}
    </p>
  )
}

export function Dot({ className }: { className?: string }) {
  return <span className={cn('h-1.5 w-1.5 rounded-full bg-current', className)} aria-hidden />
}
