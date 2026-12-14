import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  as?: 'div' | 'section' | 'article'
  tone?: 'default' | 'raised' | 'glow' | 'flat'
  padded?: boolean
}

export function Card({ as: Tag = 'div', tone = 'default', padded = true, className, children, ...props }: CardProps) {
  return (
    <Tag
      className={cn(
        'relative overflow-hidden rounded-3xl border',
        tone === 'default' && 'border-white/[0.065] bg-panel/90',
        tone === 'raised' && 'border-white/[0.07] bg-raised/80',
        tone === 'glow' && 'surface-sheen border-emerald-500/15 bg-panel',
        tone === 'flat' && 'border-transparent bg-white/[0.025]',
        padded && 'p-5',
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  )
}

export function IconBubble({
  children,
  tone = 'emerald',
  size = 'md',
  className,
}: {
  children: ReactNode
  tone?: 'emerald' | 'sky' | 'neutral' | 'amber'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-2xl border',
        size === 'sm' && 'h-8 w-8 rounded-xl',
        size === 'md' && 'h-10 w-10',
        size === 'lg' && 'h-12 w-12 rounded-[18px]',
        tone === 'emerald' && 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300',
        tone === 'sky' && 'border-sky-400/20 bg-sky-400/10 text-sky-300',
        tone === 'neutral' && 'border-white/[0.07] bg-white/[0.04] text-muted',
        tone === 'amber' && 'border-amber-400/20 bg-amber-400/10 text-amber-300',
        className,
      )}
    >
      {children}
    </span>
  )
}
