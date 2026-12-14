import { ArrowRight, Plus, TimerReset, Zap } from 'lucide-react'
import { getRemainingSeconds, getTimerProgress, useRestTimerStore } from '../store/restTimerStore'
import { useNow } from '@/shared/hooks/useNow'
import { formatClock, cn } from '@/shared/lib/utils'
import { ProgressRing } from '@/shared/components/Progress'
import { Button } from '@/shared/components/Button'

export function RestOverlay({ nextLabel }: { nextLabel?: string }) {
  const endAt = useRestTimerStore((state) => state.endAt)
  const totalMs = useRestTimerStore((state) => state.totalMs)
  const initialSeconds = useRestTimerStore((state) => state.initialSeconds)
  const label = useRestTimerStore((state) => state.label)
  const kind = useRestTimerStore((state) => state.kind)
  const extend = useRestTimerStore((state) => state.extend)
  const stop = useRestTimerStore((state) => state.stop)
  const now = useNow(Boolean(endAt), 200)

  if (!endAt) return null

  const remaining = getRemainingSeconds(endAt, now)
  const progress = getTimerProgress(endAt, totalMs, now)
  const stacked = Math.max(0, Math.round(totalMs / 1000) - initialSeconds)
  const urgent = remaining <= 10

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 animate-fade-in bg-void/85 backdrop-blur-md" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Rest timer"
        className="relative z-10 w-full max-w-md animate-rise rounded-t-[32px] border border-white/[0.08] bg-ink px-6 pb-[calc(1.5rem+var(--safe-bottom))] pt-6 shadow-[0_-20px_80px_rgba(0,0,0,0.6)] sm:rounded-[32px] sm:pb-6"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-muted">
            <TimerReset className="h-3 w-3 text-emerald-300" />
            {kind === 'transition' ? 'Transition' : 'Rest'}
          </span>
          {stacked > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-emerald-300">
              <Zap className="h-2.5 w-2.5" />+{stacked}s stacked
            </span>
          )}
        </div>

        <div className="mt-6 flex flex-col items-center">
          <ProgressRing
            progress={progress}
            size={228}
            stroke={9}
            indicatorClassName={urgent ? 'stroke-amber-400' : 'stroke-emerald-400'}
          >
            <div className="text-center">
              <p
                className={cn(
                  'tabular font-display text-[56px] font-semibold leading-none tracking-[-0.05em]',
                  urgent ? 'text-amber-300' : 'text-chalk',
                )}
              >
                {formatClock(remaining)}
              </p>
              <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-faint">Remaining</p>
            </div>
          </ProgressRing>

          <div className="mt-5 text-center">
            <p className="text-[13px] font-semibold text-chalk">{label || 'Breathe and reset'}</p>
            {nextLabel && (
              <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-muted">
                Next <ArrowRight className="h-3 w-3 text-faint" /> {nextLabel}
              </p>
            )}
          </div>
        </div>

        <div className="mt-7 grid grid-cols-[1fr_1.2fr] gap-2.5">
          <Button
            variant="secondary"
            size="lg"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => extend(30)}
            className="border-emerald-500/20 text-emerald-300"
          >
            +30 sec
          </Button>
          <Button variant="primary" size="lg" onClick={stop}>
            Skip rest
          </Button>
        </div>
        <p className="mt-3 text-center text-[9.5px] text-faint">
          Keep stacking +30s — the countdown extends without resetting.
        </p>
      </div>
    </div>
  )
}
