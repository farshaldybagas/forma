import { Link } from 'react-router-dom'
import { ArrowRight, Clock3, Play, Sparkles } from 'lucide-react'
import type { WorkoutSession } from '../domain/types'
import { getProgramDay } from '../data/program'
import { totalSetsForDay } from '../domain/session'
import { useElapsedSeconds } from '@/shared/hooks/useNow'
import { formatClock, formatDurationWords } from '@/shared/lib/utils'
import { Card } from '@/shared/components/Card'
import { Button } from '@/shared/components/Button'
import { Badge } from '@/shared/components/Badge'
import { ProgressBar } from '@/shared/components/Progress'
import { relativeDayLabel } from '@/shared/lib/dates'

export function ActiveSessionBanner({ session }: { session: WorkoutSession }) {
  const elapsed = useElapsedSeconds(session.startedAt)
  const day = getProgramDay(session.dayId)
  const total = day ? totalSetsForDay(day) : session.totalSets
  const progress = total > 0 ? Math.min(1, session.totalSets / total) : 0
  const isToday = relativeDayLabel(session.date) === 'Today'

  return (
    <Card tone="default" className="border-amber-400/20 bg-amber-400/[0.035] p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-4">
        <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-amber-400/25 bg-amber-400/10 text-amber-300">
          <Play className="h-4 w-4 fill-current" />
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 animate-pulse rounded-full border-2 border-ink bg-amber-400" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300">Session in progress</p>
            {!isToday && <Badge tone="amber">{relativeDayLabel(session.date)}</Badge>}
          </div>
          <p className="mt-1 truncate font-display text-lg font-semibold tracking-[-0.02em] text-chalk">
            {session.dayTitle} · {session.totalSets} of {total} sets
          </p>
          <div className="mt-2 max-w-xs">
            <ProgressBar value={progress} height="h-1" indicatorClassName="bg-amber-400" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="tabular font-display text-lg font-semibold text-chalk">{formatClock(elapsed)}</p>
            <p className="text-[9px] uppercase tracking-[0.12em] text-faint">Elapsed</p>
          </div>
          <Link to={`/workout/${session.id}`}>
            <Button variant="primary" icon={<Play className="h-3.5 w-3.5 fill-current" />} trailing={<ArrowRight className="h-3.5 w-3.5" />}>
              Resume
            </Button>
          </Link>
        </div>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-[10px] text-amber-200/50">
        <Clock3 className="h-3 w-3" />
        {formatDurationWords(elapsed)} in · saved automatically after every set
        <Sparkles className="ml-auto hidden h-3 w-3 sm:block" />
      </p>
    </Card>
  )
}
