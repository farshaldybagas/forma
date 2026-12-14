import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Circle,
  Clock3,
  Dumbbell,
  Flame,
  Footprints,
  Layers3,
  MoonStar,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Wind,
} from 'lucide-react'
import { Card } from '@/shared/components/Card'
import { Badge } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { ProgressRing } from '@/shared/components/Progress'
import { Stat } from '@/shared/components/PageHeader'
import { EmptyState } from '@/shared/components/PageHeader'
import { PROGRAM } from '../data/program'
import { MUSCLES, type MuscleId, type ProgramDay, type RecoveryItem, type SetLog } from '../domain/types'
import { getExercise } from '@/features/exercises/data/exercises'
import { getLastExerciseLog, getAllSessions, recordRecovery, startWorkout } from '@/db/repositories'
import { useActiveSession } from '@/shared/hooks/useLiveData'
import { useSettings } from '@/shared/hooks/useSettings'
import { useRestTimerStore } from '../store/restTimerStore'
import { toast } from '@/shared/store/toastStore'
import { unlockAudio } from '@/shared/lib/audio'
import { cn, formatVolume } from '@/shared/lib/utils'
import { formatLoad } from '@/shared/lib/weight'
import { relativeDayLabel, todayKey } from '@/shared/lib/dates'

const DAY_ICONS = {
  strength: Dumbbell,
  recovery: Footprints,
  rest: MoonStar,
  mobility: Wind,
}

function formatTarget(sets: number, reps: number, unit: 'reps' | 'seconds'): string {
  return `${sets} × ${reps}${unit === 'seconds' ? 's' : ''}`
}

function MuscleChips({ primary, secondary }: { primary: MuscleId[]; secondary: MuscleId[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {primary.map((muscle) => (
        <span
          key={muscle}
          className="rounded-md border border-emerald-500/15 bg-emerald-500/[0.06] px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.06em] text-emerald-300/75"
        >
          {MUSCLES[muscle].shortLabel}
        </span>
      ))}
      {secondary.slice(0, 2).map((muscle) => (
        <span
          key={muscle}
          className="rounded-md border border-sky-400/10 bg-sky-400/[0.035] px-1.5 py-0.5 text-[8.5px] font-medium uppercase tracking-[0.06em] text-sky-300/50"
        >
          {MUSCLES[muscle].shortLabel}
        </span>
      ))}
    </div>
  )
}

function StrengthDay({ day }: { day: ProgramDay }) {
  const navigate = useNavigate()
  const activeSession = useActiveSession()
  const settings = useSettings()
  const today = todayKey()
  const [starting, setStarting] = useState(false)
  const exerciseIds = useMemo(
    () => day.pairs.flatMap((pair) => pair.exercises.map((programSet) => programSet.exerciseId)),
    [day],
  )

  const lastLogs = useLiveQuery(async () => {
    const entries = await Promise.all(
      exerciseIds.map(async (id) => [id, await getLastExerciseLog(id)] as const),
    )
    return Object.fromEntries(entries.filter(([, log]) => Boolean(log))) as Record<string, SetLog>
  }, [day.id], {} as Record<string, SetLog>)

  const completedToday = useLiveQuery(
    async () => {
      const sessions = await getAllSessions()
      return sessions.find(
        (session) =>
          session.status === 'completed' && session.date === today && session.dayId === day.id && session.kind === 'strength',
      )
    },
    [day.id, today],
    undefined,
  )

  const resumeHere = activeSession?.dayId === day.id

  const start = async () => {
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
      toast('Could not start session', { tone: 'danger' })
    } finally {
      setStarting(false)
    }
  }

  const totalSets = day.pairs.reduce(
    (sum, pair) => sum + pair.exercises.reduce((pairSum, item) => pairSum + item.sets, 0),
    0,
  )
  const totalMovements = exerciseIds.length

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-2">
        <Stat dense label="Working sets" value={totalSets} icon={<Layers3 className="h-3.5 w-3.5" />} hint={`${day.pairs.length} pairs · ${totalMovements} movements`} />
        <Stat dense label="Est. time" value={`~${day.estimatedMinutes}`} suffix="min" icon={<Clock3 className="h-3.5 w-3.5" />} hint="Including rest" />
        <Stat
          dense
          label="Last logged"
          value={
            completedToday
              ? 'Today'
              : Object.values(lastLogs).sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0]
                ? relativeDayLabel(Object.values(lastLogs).sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0]!.date)
                : '—'
          }
          icon={<Flame className="h-3.5 w-3.5" />}
          hint={completedToday ? `${completedToday.totalSets} sets · ${formatVolume(completedToday.totalVolumeKg, settings.unit)}` : 'No session yet'}
        />
      </div>

      <Card tone="glow" className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-chalk">
            {resumeHere ? 'Session in progress.' : completedToday ? 'Already logged today.' : 'Ready when you are.'}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            {resumeHere
              ? 'Your cursor and every completed set are saved. Pick it back up.'
              : 'The player logs one tap at a time and starts the rest stack for you.'}
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          loading={starting}
          onClick={() => void start()}
          icon={resumeHere || activeSession ? <Play className="h-4 w-4 fill-current" /> : <Dumbbell className="h-4 w-4" />}
        >
          {resumeHere || activeSession ? 'Resume session' : completedToday ? 'Train again' : 'Start session'}
        </Button>
      </Card>

      <div className="space-y-3">
        {day.pairs.map((pair, pairIndex) => (
          <Card key={pair.id} className="p-0">
            <div className="flex items-center gap-3 border-b border-white/[0.055] px-5 py-3.5">
              <span className="grid h-8 w-8 place-items-center rounded-xl border border-emerald-500/20 bg-emerald-500/[0.08] font-display text-[13px] font-semibold text-emerald-300">
                {pair.label}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold text-chalk">Antagonist pair</p>
                <p className="text-[9px] uppercase tracking-[0.1em] text-faint">
                  {pair.exercises[0]?.sets} rounds · {pair.transitionSec}s switch · {pair.restSec}s after pair
                </p>
              </div>
              <Badge tone="neutral" className="hidden sm:inline-flex">
                Pair {pairIndex + 1} of {day.pairs.length}
              </Badge>
            </div>

            <div className="divide-y divide-white/[0.045]">
              {pair.exercises.map((programSet, exerciseIndex) => {
                const exercise = getExercise(programSet.exerciseId)
                if (!exercise) return null
                const last = lastLogs[exercise.id]
                return (
                  <div key={programSet.id} className="relative flex gap-3 px-5 py-4">
                    <div className="flex flex-col items-center">
                      <span
                        className={cn(
                          'grid h-7 w-7 place-items-center rounded-lg border text-[10px] font-bold',
                          exerciseIndex === 0
                            ? 'border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-300'
                            : 'border-sky-400/20 bg-sky-400/[0.06] text-sky-300',
                        )}
                      >
                        {pair.label}
                        {exerciseIndex + 1}
                      </span>
                      {exerciseIndex === 0 && <span className="mt-1.5 h-full w-px bg-gradient-to-b from-emerald-500/25 to-sky-400/20" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-[14px] font-semibold leading-snug text-chalk">{exercise.name}</p>
                          <p className="mt-0.5 text-[9.5px] capitalize text-faint">
                            {exercise.equipment} · {exercise.category}
                          </p>
                        </div>
                        <span className="rounded-lg border border-white/[0.07] bg-white/[0.025] px-2 py-1 font-display text-[13px] font-semibold text-chalk">
                          {formatTarget(programSet.sets, programSet.targetReps, programSet.unit)}
                        </span>
                      </div>
                      <div className="mt-2">
                        <MuscleChips primary={exercise.primaryMuscles} secondary={exercise.secondaryMuscles} />
                      </div>
                      <p className="mt-2 line-clamp-1 text-[10.5px] leading-relaxed text-muted/80">{exercise.cue}</p>
                      {last && (
                        <p className="mt-1.5 text-[9.5px] text-faint">
                          Last: {last.actualReps} reps
                          {last.weightKg > 0 ? ` · ${formatLoad(last.weightKg, settings.unit)}` : ' · bodyweight'} · {relativeDayLabel(last.date)}
                        </p>
                      )}
                      {programSet.note && (
                        <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-amber-400/[0.06] px-1.5 py-0.5 text-[9px] text-amber-200/60">
                          <Sparkles className="h-2.5 w-2.5" />
                          {programSet.note}
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}

const RECOVERY_ICONS = {
  walk: Footprints,
  water: Sparkles,
  sleep: MoonStar,
  breath: Wind,
  mobility: RotateCcw,
  sun: Sparkles,
  moon: MoonStar,
  stretch: RotateCcw,
}

function RecoveryDay({ day }: { day: ProgramDay }) {
  const navigate = useNavigate()
  const today = todayKey()
  const storageKey = `forma-recovery-${today}-${day.slug}`
  const [checked, setChecked] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem(storageKey)
      return new Set<string>(stored ? (JSON.parse(stored) as string[]) : [])
    } catch {
      return new Set<string>()
    }
  })
  const [saving, setSaving] = useState(false)
  const startTimer = useRestTimerStore((state) => state.start)
  const endAt = useRestTimerStore((state) => state.endAt)
  const timerLabel = useRestTimerStore((state) => state.label)
  const [holding, setHolding] = useState<string | null>(null)

  const existing = useLiveQuery(
    async () => {
      const sessions = await getAllSessions()
      return sessions.find(
        (session) => session.status === 'completed' && session.date === today && session.dayId === day.id,
      )
    },
    [day.id, today],
    undefined,
  )

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(Array.from(checked)))
    } catch {
      // Storage is optional for the pre-save checklist.
    }
  }, [checked, storageKey])

  // If a hold timer finishes, tick that item as complete.
  useEffect(() => {
    if (!endAt && holding && !timerLabel.startsWith('Hold ·')) {
      setHolding(null)
    }
    if (!endAt && holding && timerLabel.startsWith('Hold ·')) {
      const item = day.recovery.find((entry) => `Hold · ${entry.title}` === timerLabel)
      if (item) {
        setChecked((prev) => new Set(prev).add(item.id))
      }
      setHolding(null)
    }
  }, [endAt, holding, timerLabel, day.recovery])

  const toggle = (id: string) => {
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const startHold = async (item: RecoveryItem) => {
    await unlockAudio()
    setHolding(item.id)
    startTimer(item.seconds ?? 60, `Hold · ${item.title}`, 'manual')
  }

  const complete = async () => {
    if (checked.size === 0) return
    setSaving(true)
    try {
      const items = day.recovery.filter((item) => checked.has(item.id))
      await recordRecovery(day, items)
      localStorage.removeItem(storageKey)
      toast(`${day.title} logged`, {
        description: `${items.length} recovery habits checked in.`,
        tone: 'success',
      })
      navigate('/')
    } catch {
      toast('Could not save recovery', { tone: 'danger' })
    } finally {
      setSaving(false)
    }
  }

  const progress = day.recovery.length > 0 ? checked.size / day.recovery.length : 0
  const allDone = day.recovery.length > 0 && checked.size >= day.recovery.length
  const Icon = DAY_ICONS[day.kind]

  if (existing) {
    return (
      <Card tone="glow" className="p-7 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-300">
          <Check className="h-6 w-6" />
        </span>
        <h2 className="mt-4 font-display text-2xl font-semibold text-chalk">{day.title} logged</h2>
        <p className="mx-auto mt-2 max-w-sm text-[12px] leading-relaxed text-muted">
          {existing.totalSets} habits checked in today. Recovery counts toward your consistency matrix.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Button variant="primary" onClick={() => navigate('/')}>
            Back to today
          </Button>
          <Button variant="ghost" onClick={() => navigate('/progress')}>
            See progress
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <Card tone="glow" className="p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <ProgressRing progress={progress} size={72} stroke={5}>
            <span className="font-display text-sm font-semibold text-emerald-300">
              {checked.size}/{day.recovery.length}
            </span>
          </ProgressRing>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Icon className="h-4 w-4 text-emerald-300" />
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-300/80">
                {day.kind === 'rest' ? 'Full rest protocol' : day.kind === 'mobility' ? 'Guided mobility flow' : 'Active recovery'}
              </p>
            </div>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-[-0.025em] text-chalk">
              {allDone ? 'Reset complete.' : 'Check in, one habit at a time.'}
            </h2>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              {allDone ? 'Log it to mark the day and build the streak.' : 'Everything here is optional. Do what the body needs today.'}
            </p>
          </div>
        </div>
      </Card>

      <div className="space-y-2.5">
        {day.recovery.map((item) => {
          const isChecked = checked.has(item.id)
          const ItemIcon = RECOVERY_ICONS[item.icon] ?? Sparkles
          const isHolding = holding === item.id && Boolean(endAt)
          return (
            <Card
              key={item.id}
              className={cn(
                'flex items-start gap-3 p-4 transition',
                isChecked ? 'border-emerald-500/20 bg-emerald-500/[0.035]' : 'hover:border-white/[0.11]',
              )}
            >
              <button
                type="button"
                onClick={() => toggle(item.id)}
                aria-pressed={isChecked}
                aria-label={`Mark ${item.title} ${isChecked ? 'incomplete' : 'complete'}`}
                className={cn(
                  'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg border transition',
                  isChecked
                    ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                    : 'border-white/[0.12] bg-white/[0.02] text-transparent hover:border-emerald-500/30',
                )}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <ItemIcon className={cn('h-3.5 w-3.5', isChecked ? 'text-emerald-300/70' : 'text-faint')} />
                  <p className={cn('text-[13px] font-semibold', isChecked ? 'text-chalk/60 line-through' : 'text-chalk')}>
                    {item.title}
                  </p>
                  {item.minutes && <Badge tone="neutral">{item.minutes} min</Badge>}
                  {item.seconds && <Badge tone="neutral">{item.seconds}s hold</Badge>}
                </div>
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{item.detail}</p>
              </div>
              {item.seconds && (
                <Button
                  variant={isHolding ? 'outline' : 'ghost'}
                  size="sm"
                  onClick={() => void startHold(item)}
                  icon={isHolding ? <Timer className="h-3 w-3 animate-pulse" /> : <Play className="h-3 w-3" />}
                  className="shrink-0"
                >
                  {isHolding ? 'Holding' : 'Hold'}
                </Button>
              )}
            </Card>
          )
        })}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => void complete()}
          loading={saving}
          disabled={checked.size === 0}
          icon={<Check className="h-4 w-4" />}
        >
          Log {checked.size > 0 ? `${checked.size} ` : ''}recovery {checked.size === 1 ? 'habit' : 'habits'}
        </Button>
        <Button variant="ghost" size="lg" onClick={() => navigate('/')}>
          Not today
        </Button>
      </div>
      <p className="text-center text-[9.5px] text-faint">
        Recovery check-ins appear in your 52-week matrix but never add training volume.
      </p>
    </div>
  )
}

export function DayPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const day = PROGRAM.days.find((item) => item.slug === slug)

  if (!day) {
    return (
      <EmptyState
        icon={<Circle className="h-5 w-5" />}
        title="Day not found"
        description="That rhythm is not part of the current program."
        action={<Button onClick={() => navigate('/program')}>Back to program</Button>}
      />
    )
  }

  const Icon = DAY_ICONS[day.kind]
  const prevDay = PROGRAM.days.find((item) => item.weekday === (day.weekday + 6) % 7)
  const nextDay = PROGRAM.days.find((item) => item.weekday === (day.weekday + 1) % 7)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate('/program')}>
          Program
        </Button>
        <div className="flex items-center gap-1.5 text-[10px] text-faint">
          <span className="inline-flex items-center gap-1">
            {prevDay && (
              <Link to={`/day/${prevDay.slug}`} className="rounded-lg px-2 py-1 transition hover:bg-white/5 hover:text-chalk">
                {prevDay.title}
              </Link>
            )}
          </span>
          <span className="text-white/15">/</span>
          <span className="inline-flex items-center gap-1">
            {nextDay && (
              <Link to={`/day/${nextDay.slug}`} className="rounded-lg px-2 py-1 transition hover:bg-white/5 hover:text-chalk">
                {nextDay.title}
              </Link>
            )}
          </span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-white/[0.065] bg-panel/90 p-5 sm:p-7">
        <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-500/[0.055] blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400/80">
              Day {day.weekday + 1} of 7
            </span>
            <span className="h-3 w-px bg-white/10" />
            <Badge tone={day.kind === 'strength' ? 'emerald' : day.kind === 'rest' ? 'sky' : 'amber'}>
              {day.kind === 'recovery' ? 'Active rest' : day.kind === 'rest' ? 'Full rest' : day.kind}
            </Badge>
          </div>
          <div className="mt-3 flex items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-[40px] font-semibold leading-[0.95] tracking-[-0.045em] text-chalk sm:text-[52px]">
                {day.title}
              </h1>
              <p className="mt-2 text-[12.5px] font-medium text-emerald-200/60">{day.focus}</p>
              <p className="mt-2 max-w-lg text-[11px] leading-relaxed text-muted">{day.subtitle}. {day.kind === 'strength' ? 'Move between the pair with intent; the long rest comes after both sides.' : 'Keep the effort easy and the consistency high.'}</p>
            </div>
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.07] text-emerald-300 sm:h-14 sm:w-14">
              <Icon className="h-5 w-5" strokeWidth={1.8} />
            </span>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="h-3.5 w-3.5 text-faint" />
              {day.estimatedMinutes ? `~${day.estimatedMinutes} min` : 'All day'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Layers3 className="h-3.5 w-3.5 text-faint" />
              {day.kind === 'strength'
                ? `${day.pairs.length} pairs · ${day.pairs.reduce((sum, pair) => sum + pair.exercises.reduce((n, e) => n + e.sets, 0), 0)} sets`
                : `${day.recovery.length} recovery habits`}
            </span>
            {day.kind === 'strength' && (
              <span className="inline-flex items-center gap-1.5">
                <ArrowRight className="h-3.5 w-3.5 text-faint" />
                Antagonist paired sets
              </span>
            )}
          </div>
        </div>
      </div>

      {day.kind === 'strength' ? <StrengthDay day={day} /> : <RecoveryDay day={day} />}
    </div>
  )
}
