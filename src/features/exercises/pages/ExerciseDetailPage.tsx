import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Clock3,
  Dumbbell,
  History,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Card } from '@/shared/components/Card'
import { Badge, SectionLabel } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { EmptyState, Stat } from '@/shared/components/PageHeader'
import { BodyMap } from '@/features/3d-viewer/components/BodyMap'
import { db } from '@/db/database'
import { getExerciseHistory } from '@/db/repositories'
import { EQUIPMENT_LABELS, MUSCLES } from '@/features/workout/domain/types'
import { formatVolume, pluralize } from '@/shared/lib/utils'
import { formatLoad, kgToDisplay } from '@/shared/lib/weight'
import { useSettings } from '@/shared/hooks/useSettings'
import { relativeDayLabel, shortDate } from '@/shared/lib/dates'

export function ExerciseDetailPage() {
  const { exerciseId } = useParams<{ exerciseId: string }>()
  const navigate = useNavigate()
  const settings = useSettings()
  const exercise = useLiveQuery(
    async () => (exerciseId ? db.exercises.get(exerciseId) : undefined),
    [exerciseId],
    undefined,
  )
  const history = useLiveQuery(
    async () => (exerciseId ? getExerciseHistory(exerciseId) : []),
    [exerciseId],
    [],
  )

  if (!exercise) {
    return (
      <EmptyState
        icon={<Dumbbell className="h-5 w-5" />}
        title="Movement not found"
        description="The library may have been updated, or this movement was removed."
        action={<Button onClick={() => navigate('/library')}>Back to library</Button>}
      />
    )
  }

  const totalVolume = history.reduce((sum, log) => sum + log.actualReps * log.weightKg, 0)
  const bestWeight = history.reduce((best, log) => Math.max(best, log.weightKg), 0)
  const lastLog = history[0]

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Link
          to="/library"
          className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-faint transition hover:bg-white/5 hover:text-chalk"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Library
        </Link>
        <div className="flex items-center gap-1.5">
          {exercise.isCustom && <Badge tone="emerald">Custom</Badge>}
          <Badge tone="neutral">{exercise.category}</Badge>
        </div>
      </div>

      <header>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400/80">
          {EQUIPMENT_LABELS[exercise.equipment]} movement
        </p>
        <h1 className="mt-2 font-display text-[34px] font-semibold leading-[1.02] tracking-[-0.04em] text-chalk sm:text-[44px]">
          {exercise.name}
        </h1>
        <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed text-muted">{exercise.cue}</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="order-2 space-y-4 lg:order-1">
          <Card tone="glow" className="p-5">
            <SectionLabel>How to execute</SectionLabel>
            <ol className="mt-4 space-y-4">
              {exercise.instructions.map((instruction, index) => (
                <li key={instruction} className="flex gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-emerald-500/15 bg-emerald-500/[0.06] font-display text-[10px] font-semibold text-emerald-300">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <p className="text-[12px] leading-relaxed text-muted">{instruction}</p>
                </li>
              ))}
            </ol>
            <div className="mt-5 flex items-start gap-2 border-t border-white/[0.055] pt-4">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400/60" />
              <p className="text-[10.5px] italic leading-relaxed text-faint">“{exercise.cue}”</p>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <SectionLabel>Muscles worked</SectionLabel>
              <span className="text-[9px] text-faint">{pluralize(exercise.primaryMuscles.length, 'prime mover')}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {exercise.primaryMuscles.map((muscle) => (
                <span
                  key={muscle}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/[0.07] px-2.5 py-1 text-[10px] font-semibold text-emerald-200/80"
                >
                  <span className="h-1 w-1 rounded-full bg-emerald-400" />
                  {MUSCLES[muscle]?.label ?? muscle}
                </span>
              ))}
              {exercise.secondaryMuscles.map((muscle) => (
                <span
                  key={muscle}
                  className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/15 bg-sky-400/[0.04] px-2.5 py-1 text-[10px] font-medium text-sky-200/60"
                >
                  <span className="h-1 w-1 rounded-full bg-sky-400" />
                  {MUSCLES[muscle]?.label ?? muscle}
                </span>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <SectionLabel>Your history</SectionLabel>
                <p className="mt-1 font-display text-lg font-semibold tracking-[-0.02em] text-chalk">
                  {history.length > 0 ? `${history.length} logged sets` : 'No sets yet'}
                </p>
              </div>
              {lastLog && (
                <Badge tone="emerald">
                  <CalendarDays className="h-2.5 w-2.5" />
                  {relativeDayLabel(lastLog.date)}
                </Badge>
              )}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <Stat label="Best load" value={bestWeight > 0 ? `${kgToDisplay(bestWeight, settings.unit)}` : '—'} suffix={settings.unit} />
              <Stat label="Volume" value={totalVolume > 0 ? formatVolume(totalVolume, settings.unit) : '—'} />
              <Stat label="Sets" value={history.length} />
            </div>

            {history.length > 0 ? (
              <div className="mt-4 space-y-1.5">
                {history.slice(0, 6).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center gap-3 rounded-xl border border-white/[0.045] bg-white/[0.015] px-3 py-2.5"
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-md border border-white/[0.06] text-[8px] font-bold text-faint">
                      {log.pairLabel}
                    </span>
                    <span className="text-[10px] text-muted">{shortDate(log.date)}</span>
                    <span className="ml-auto tabular text-[10px] font-semibold text-chalk">
                      {log.actualReps} × {formatLoad(log.weightKg, settings.unit)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-xl border border-dashed border-white/[0.08] px-4 py-5 text-center text-[10.5px] text-faint">
                Log this movement in a session and its history will appear here.
              </p>
            )}
          </Card>
        </div>

        <div className="order-1 lg:order-2">
          <div className="sticky top-6">
            <BodyMap
              primaryMuscles={exercise.primaryMuscles}
              secondaryMuscles={exercise.secondaryMuscles}
              title="Anatomy"
              subtitle={exercise.name}
              height="h-[420px] sm:h-[520px]"
            />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-white/[0.055] bg-white/[0.02] px-3 py-2.5">
                <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-emerald-300/60">Agonist</p>
                <p className="mt-1 text-[10.5px] text-chalk/80">
                  {exercise.primaryMuscles.map((muscle) => MUSCLES[muscle]?.shortLabel).join(' · ')}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.055] bg-white/[0.02] px-3 py-2.5">
                <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-sky-300/60">Synergist</p>
                <p className="mt-1 text-[10.5px] text-chalk/80">
                  {exercise.secondaryMuscles.length > 0
                    ? exercise.secondaryMuscles.map((muscle) => MUSCLES[muscle]?.shortLabel).join(' · ')
                    : 'None'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.055] bg-white/[0.018] px-4 py-3">
        <span className="inline-flex items-center gap-2 text-[10px] text-faint">
          <History className="h-3.5 w-3.5" />
          All-time movement history stays on this device
        </span>
        <div className="flex items-center gap-3 text-[10px] text-faint">
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="h-3 w-3" /> {lastLog ? relativeDayLabel(lastLog.date) : 'Never logged'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <TrendingUp className="h-3 w-3" /> {bestWeight > 0 ? `${bestWeight}kg best` : 'Bodyweight'}
          </span>
          <Link to="/library" className="inline-flex items-center gap-0.5 font-semibold text-emerald-300/70 hover:text-emerald-300">
            Browse <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  )
}
