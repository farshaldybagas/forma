import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  Clock3,
  Dumbbell,
  Layers3,
  MoonStar,
  Play,
  Sparkles,
  Wind,
  Footprints,
} from 'lucide-react'
import type { ProgramDay, WorkoutSession } from '../domain/types'
import { MUSCLES } from '../domain/types'
import { totalExercises, totalWorkingSets } from '../data/program'
import { getExercise } from '@/features/exercises/data/exercises'
import { startWorkout } from '@/db/repositories'
import { Card } from '@/shared/components/Card'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { toast } from '@/shared/store/toastStore'
import { unlockAudio } from '@/shared/lib/audio'
import { todayKey } from '@/shared/lib/dates'

export function TodayHero({
  day,
  activeSession,
  completedToday,
}: {
  day: ProgramDay
  activeSession?: WorkoutSession
  completedToday?: WorkoutSession
}) {
  const navigate = useNavigate()
  const [starting, setStarting] = useState(false)
  const isStrength = day.kind === 'strength'
  const sets = totalWorkingSets(day)
  const exerciseCount = totalExercises(day)
  const primaryMuscles = Array.from(
    new Set(
      day.pairs.flatMap((pair) =>
        pair.exercises.flatMap((programSet) => getExercise(programSet.exerciseId)?.primaryMuscles ?? []),
      ),
    ),
  )

  const start = async () => {
    if (!isStrength) {
      navigate(`/day/${day.slug}`)
      return
    }
    if (activeSession) {
      navigate(`/workout/${activeSession.id}`)
      return
    }
    setStarting(true)
    try {
      await unlockAudio()
      const session = await startWorkout(day)
      navigate(`/workout/${session.id}`)
    } catch {
      toast('Could not start session', { tone: 'danger', description: 'Check that local storage is available.' })
    } finally {
      setStarting(false)
    }
  }

  return (
    <Card tone="glow" className="p-0">
      <div className="grid lg:grid-cols-[1.55fr_1fr]">
        <div className="relative p-5 sm:p-7 lg:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400/80">
              Today · Day {day.weekday + 1} of 7
            </span>
            <span className="h-3 w-px bg-white/10" />
            <Badge tone={isStrength ? 'emerald' : day.kind === 'rest' ? 'sky' : 'amber'}>
              {day.kind === 'recovery' ? 'Active rest' : day.kind === 'rest' ? 'Full rest' : day.kind}
            </Badge>
            {completedToday && (
              <Badge tone="emerald">
                <Check className="h-2.5 w-2.5" /> Logged
              </Badge>
            )}
          </div>

          <div className="mt-4 flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-[42px] font-semibold leading-[0.95] tracking-[-0.045em] text-chalk sm:text-[52px]">
                {day.title}
              </h2>
              <p className="mt-2 text-[13px] font-medium text-emerald-200/70">{day.subtitle}</p>
            </div>
            <span className="mt-1 grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-300 sm:h-14 sm:w-14">
              {isStrength ? (
                <Dumbbell className="h-5 w-5" strokeWidth={1.8} />
              ) : day.kind === 'rest' ? (
                <MoonStar className="h-5 w-5" strokeWidth={1.8} />
              ) : day.kind === 'mobility' ? (
                <Wind className="h-5 w-5" strokeWidth={1.8} />
              ) : (
                <Footprints className="h-5 w-5" strokeWidth={1.8} />
              )}
            </span>
          </div>

          <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-muted">{day.focus}</p>

          {isStrength && primaryMuscles.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {primaryMuscles.slice(0, 5).map((muscle) => (
                <span
                  key={muscle}
                  className="rounded-full border border-emerald-500/15 bg-emerald-500/[0.06] px-2.5 py-1 text-[9.5px] font-semibold text-emerald-200/70"
                >
                  {MUSCLES[muscle].shortLabel}
                </span>
              ))}
              {primaryMuscles.length > 5 && (
                <span className="rounded-full border border-white/[0.07] px-2.5 py-1 text-[9.5px] text-faint">
                  +{primaryMuscles.length - 5}
                </span>
              )}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10.5px] text-muted">
            {isStrength ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <Layers3 className="h-3.5 w-3.5 text-faint" />
                  {day.pairs.length} antagonistic pairs
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Dumbbell className="h-3.5 w-3.5 text-faint" />
                  {exerciseCount} exercises · {sets} sets
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="h-3.5 w-3.5 text-faint" />
                  ~{day.estimatedMinutes} min
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-faint" />
                  {day.recovery.length} recovery habits
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="h-3.5 w-3.5 text-faint" />
                  {day.estimatedMinutes ? `~${day.estimatedMinutes} min` : 'All day'}
                </span>
              </>
            )}
          </div>

          <div className="mt-7 flex flex-wrap gap-2.5">
            <Button
              size="lg"
              variant="primary"
              loading={starting}
              onClick={() => void start()}
              icon={
                activeSession ? (
                  <Play className="h-4 w-4 fill-current" />
                ) : completedToday ? (
                  <Check className="h-4 w-4" />
                ) : isStrength ? (
                  <Play className="h-4 w-4 fill-current" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )
              }
              trailing={!activeSession && !completedToday ? <ArrowRight className="h-4 w-4 opacity-50" /> : undefined}
            >
              {activeSession
                ? 'Resume session'
                : completedToday
                  ? 'Train again'
                  : isStrength
                    ? 'Start focus session'
                    : 'Open recovery flow'}
            </Button>
            <Button variant="ghost" size="lg" onClick={() => navigate(`/day/${day.slug}`)}>
              Preview plan
            </Button>
          </div>
        </div>

        <div className="relative hidden overflow-hidden border-l border-white/[0.055] bg-[radial-gradient(120%_100%_at_100%_0%,rgba(16,185,129,0.09),transparent_60%)] p-7 lg:flex lg:flex-col lg:justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-faint">Session architecture</span>
            <span className="tabular font-display text-[11px] font-medium text-faint">
              {String(day.weekday + 1).padStart(2, '0')} / 07
            </span>
          </div>

          {isStrength ? (
            <div className="relative my-6 flex flex-1 items-center justify-center">
              <div className="absolute h-40 w-40 rounded-full border border-dashed border-white/[0.08]" />
              <div className="absolute h-28 w-28 rounded-full border border-emerald-500/15" />
              <div className="relative grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.07] px-3 py-3">
                  <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-emerald-300/70">Agonist</p>
                  <p className="mt-1 font-display text-lg font-semibold text-emerald-200">{day.pairs[0]?.label}1</p>
                  <p className="text-[9px] text-emerald-200/40">works</p>
                </div>
                <div className="mt-6 rounded-2xl border border-sky-400/20 bg-sky-400/[0.06] px-3 py-3">
                  <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-sky-300/70">Antagonist</p>
                  <p className="mt-1 font-display text-lg font-semibold text-sky-200">{day.pairs[0]?.label}2</p>
                  <p className="text-[9px] text-sky-200/40">recovers</p>
                </div>
              </div>
              <div className="absolute bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/[0.07] bg-ink/80 px-3 py-1.5 backdrop-blur">
                <span className="h-1 w-1 animate-pulse rounded-full bg-emerald-400" />
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-muted">Alternate · rest · repeat</span>
              </div>
            </div>
          ) : (
            <div className="my-6 flex flex-1 flex-col justify-center">
              <p className="font-display text-6xl font-semibold tracking-[-0.06em] text-white/[0.06]">
                {day.kind === 'rest' ? 'OFF' : day.kind === 'mobility' ? 'MOB' : 'EASY'}
              </p>
              <p className="mt-2 max-w-[200px] text-[11px] leading-relaxed text-faint">
                {day.kind === 'rest'
                  ? 'No training load. Sleep, food, and daylight do the work.'
                  : day.kind === 'mobility'
                    ? 'Guided holds and flows to restore range for next week.'
                    : 'Low-intensity movement to keep circulation humming.'}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-white/[0.055] pt-3">
            <span className="text-[9px] uppercase tracking-[0.14em] text-faint">5-day APS</span>
            <span className="text-[9px] font-semibold text-emerald-300/70">APS · 5 day</span>
          </div>
        </div>
      </div>
      {completedToday && (
        <div className="flex items-center gap-2 border-t border-emerald-500/10 bg-emerald-500/[0.04] px-5 py-2.5 text-[10px] text-emerald-200/60">
          <Check className="h-3 w-3" />
          Session logged for {todayKey()}. Volume and set counts are in your progress view.
        </div>
      )}
    </Card>
  )
}
