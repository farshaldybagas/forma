import { Pause, Plus, X } from 'lucide-react'
import {
  getRemainingSeconds,
  getTimerProgress,
  useRestTimerStore,
} from '../store/restTimerStore'
import { useNow } from '@/shared/hooks/useNow'
import { formatClock, cn } from '@/shared/lib/utils'
import { ProgressRing } from '@/shared/components/Progress'

export function RestTimerDock() {
  const endAt = useRestTimerStore((state) => state.endAt)
  const totalMs = useRestTimerStore((state) => state.totalMs)
  const label = useRestTimerStore((state) => state.label)
  const extend = useRestTimerStore((state) => state.extend)
  const stop = useRestTimerStore((state) => state.stop)
  const now = useNow(Boolean(endAt), 250)

  if (!endAt) return null
  const remaining = getRemainingSeconds(endAt, now)
  const progress = getTimerProgress(endAt, totalMs, now)
  const urgent = remaining <= 10

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+var(--safe-bottom))] z-45 flex justify-center px-4 lg:bottom-6 lg:left-auto lg:right-8 lg:justify-end">
      <div className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-emerald-500/20 bg-ink/95 p-2.5 pl-3 shadow-2xl backdrop-blur-xl animate-rise">
        <ProgressRing
          progress={progress}
          size={40}
          stroke={3.5}
          indicatorClassName={urgent ? 'stroke-amber-400' : 'stroke-emerald-400'}
        >
          <Pause className="h-3.5 w-3.5 text-emerald-300" />
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10px] font-semibold text-muted">{label || 'Rest timer'}</p>
          <p className={cn('tabular font-display text-xl font-semibold leading-tight', urgent ? 'text-amber-300' : 'text-chalk')}>
            {formatClock(remaining)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => extend(30)}
          className="flex h-9 items-center gap-1 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-2.5 text-[11px] font-bold text-emerald-300 transition hover:bg-emerald-500/20 active:scale-95"
          aria-label="Add 30 seconds to rest"
        >
          <Plus className="h-3.5 w-3.5" />
          30s
        </button>
        <button
          type="button"
          onClick={stop}
          className="grid h-9 w-9 place-items-center rounded-xl text-faint transition hover:bg-white/5 hover:text-chalk"
          aria-label="Stop rest timer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
