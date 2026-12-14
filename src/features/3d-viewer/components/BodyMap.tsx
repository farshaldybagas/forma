import { lazy, Suspense } from 'react'
import { Scan, Sparkles } from 'lucide-react'
import type { MuscleId } from '@/features/workout/domain/types'
import { Badge, SectionLabel } from '@/shared/components/Badge'
import { cn } from '@/shared/lib/utils'

const MannequinCanvas = lazy(() =>
  import('./MannequinCanvas').then((module) => ({ default: module.MannequinCanvas })),
)

function BodyFallback() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="relative">
        <div className="absolute inset-0 rounded-full bg-emerald-500/20 blur-2xl" />
        <div className="relative flex h-44 w-24 flex-col items-center gap-1.5 opacity-40">
          <span className="h-9 w-9 rounded-full border border-emerald-400/40" />
          <span className="h-16 w-14 rounded-[40%] border border-emerald-400/25" />
          <span className="flex gap-2">
            <span className="h-16 w-4 rounded-full border border-emerald-400/20" />
            <span className="h-16 w-4 rounded-full border border-emerald-400/20" />
          </span>
        </div>
      </div>
      <p className="absolute bottom-16 text-[9px] font-bold uppercase tracking-[0.18em] text-faint">Loading body map</p>
    </div>
  )
}

export function BodyMap({
  primaryMuscles,
  secondaryMuscles = [],
  title = 'Body map',
  subtitle,
  badge,
  height = 'h-[430px] sm:h-[500px]',
  className,
  compact = false,
  showHint = true,
}: {
  primaryMuscles: MuscleId[]
  secondaryMuscles?: MuscleId[]
  title?: string
  subtitle?: string
  badge?: string
  height?: string
  className?: string
  compact?: boolean
  showHint?: boolean
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-3xl border border-white/[0.065] bg-[radial-gradient(110%_80%_at_50%_0%,rgba(16,185,129,0.08),transparent_55%),linear-gradient(180deg,#0d1512_0%,#080c0a_100%)]',
        height,
        className,
      )}
    >
      <div
        aria-hidden
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          maskImage: 'radial-gradient(ellipse 60% 55% at 50% 48%, black, transparent 78%)',
        }}
      />
      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-4">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-xl border border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-300">
            <Scan className="h-3.5 w-3.5" />
          </span>
          <div>
            <SectionLabel className="text-emerald-300/60">{title}</SectionLabel>
            {subtitle && <p className="mt-0.5 max-w-[210px] truncate text-[10.5px] text-muted">{subtitle}</p>}
          </div>
        </div>
        {badge && <Badge tone="emerald">{badge}</Badge>}
      </div>

      <div className="absolute inset-x-0 bottom-11 top-11 sm:bottom-12 sm:top-12">
        <Suspense fallback={<BodyFallback />}>
          <MannequinCanvas primaryMuscles={primaryMuscles} secondaryMuscles={secondaryMuscles} />
        </Suspense>
      </div>

      {!compact && (
        <div className="absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-end justify-between gap-2 bg-gradient-to-t from-void/85 to-transparent px-4 pb-4 pt-10">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[9px] font-semibold text-emerald-300/80">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              Agonist
            </span>
            <span className="inline-flex items-center gap-1.5 text-[9px] font-semibold text-sky-300/80">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]" />
              Synergist
            </span>
          </div>
          {showHint && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-black/25 px-2.5 py-1 text-[8.5px] font-medium text-faint backdrop-blur">
              <Sparkles className="h-2.5 w-2.5 text-emerald-400/60" />
              Drag to rotate
            </span>
          )}
        </div>
      )}
    </div>
  )
}
