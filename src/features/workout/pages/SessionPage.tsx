import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Check,
  ChevronRight,
  Clock3,
  Flame,
  Gauge,
  Info,
  Layers3,
  LogOut,
  Sparkles,
  Timer,
  TriangleAlert,
  X,
  Zap,
} from 'lucide-react'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { ProgressBar } from '@/shared/components/Progress'
import { Stepper } from '@/shared/components/Stepper'
import { Modal } from '@/shared/components/Modal'
import { RestOverlay } from '../components/RestOverlay'
import { useSession, useSessionLogs } from '@/shared/hooks/useLiveData'
import { useSettings } from '@/shared/hooks/useSettings'
import { useElapsedSeconds } from '@/shared/hooks/useNow'
import { useWakeLock } from '@/shared/hooks/useWakeLock'
import {
  advanceSessionCursor,
  discardWorkout,
  logSet,
} from '@/db/repositories'
import { getProgramDay } from '../data/program'
import {
  buildSequence,
  getContextAt,
  getNextCursor,
  restAfterStep,
  contextProgress,
  validateCursor,
} from '../domain/session'
import { MUSCLES } from '../domain/types'
import { getExercise } from '@/features/exercises/data/exercises'
import { useRestTimerStore } from '../store/restTimerStore'
import { playSetLogged, unlockAudio, vibrate } from '@/shared/lib/audio'
import { toast } from '@/shared/store/toastStore'
import { cn, formatClock } from '@/shared/lib/utils'
import { displayToKg, formatLoad, kgToDisplay, maxLoad, stepInUnit } from '@/shared/lib/weight'

function LoadingScreen() {
  return (
    <div className="flex min-h-dvh flex-col bg-void">
      <div className="flex items-center justify-between border-b border-white/[0.05] px-5 py-4">
        <div className="h-9 w-9 animate-pulse rounded-xl bg-white/[0.05]" />
        <div className="h-3 w-24 animate-pulse rounded-full bg-white/[0.05]" />
        <div className="h-9 w-9 animate-pulse rounded-xl bg-white/[0.05]" />
      </div>
      <div className="mx-auto w-full max-w-2xl flex-1 space-y-4 p-5">
        <div className="h-24 animate-pulse rounded-3xl bg-white/[0.03]" />
        <div className="h-80 animate-pulse rounded-3xl bg-white/[0.03]" />
        <div className="h-24 animate-pulse rounded-3xl bg-white/[0.03]" />
      </div>
    </div>
  )
}

function MissingSession() {
  const navigate = useNavigate()
  return (
    <div className="grid min-h-dvh place-items-center bg-void p-6">
      <div className="max-w-sm text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] text-amber-300">
          <TriangleAlert className="h-6 w-6" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-chalk">Session not found</h1>
        <p className="mt-2 text-[12px] leading-relaxed text-muted">
          It may have been discarded, or this link belongs to another device. Forma stores sessions locally.
        </p>
        <Button className="mt-5" onClick={() => navigate('/')}>
          Back to today
        </Button>
      </div>
    </div>
  )
}

export function SessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const session = useSession(sessionId)
  const logs = useSessionLogs(sessionId) ?? []
  const settings = useSettings()
  const elapsed = useElapsedSeconds(session?.startedAt, session?.status === 'active')
  const [actualReps, setActualReps] = useState(0)
  const [weight, setWeight] = useState(0)
  const [logging, setLogging] = useState(false)
  const [exitOpen, setExitOpen] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [restNextLabel, setRestNextLabel] = useState<string | undefined>()
  const [missing, setMissing] = useState(false)
  const navigated = useRef(false)
  const startRest = useRestTimerStore((state) => state.start)
  const stopRest = useRestTimerStore((state) => state.stop)
  const restEndAt = useRestTimerStore((state) => state.endAt)

  const day = session ? getProgramDay(session.dayId) : undefined
  const sequence = useMemo(() => (day ? buildSequence(day) : []), [day])
  const cursor = session && day ? validateCursor(day, session.cursor) : null
  const context = day && cursor ? getContextAt(day, cursor) : null
  const progress = day && cursor ? contextProgress(day, cursor) : { current: 0, total: 0 }
  const isComplete = sequence.length > 0 && logs.length >= sequence.length
  const pair = context?.pair
  const currentExerciseLogs = context ? logs.filter((log) => log.exerciseId === context.exercise.id) : []

  useWakeLock(settings.wakeLockEnabled, session?.status === 'active')

  useEffect(() => {
    if (session) return
    const timer = window.setTimeout(() => setMissing(true), 2600)
    return () => window.clearTimeout(timer)
  }, [session])

  useEffect(() => {
    if (!session) return
    if (session.status === 'completed' || isComplete) {
      if (navigated.current) return
      navigated.current = true
      stopRest()
      navigate(`/workout/${session.id}/summary`, { replace: true })
    }
  }, [session, isComplete, navigate, stopRest])

  const contextKey = context
    ? `${context.pairIndex}-${context.exerciseIndex}-${context.setNumber}`
    : ''

  useEffect(() => {
    if (!context) return
    setActualReps(context.programSet.targetReps)
    const previous = [...logs]
      .filter((log) => log.exerciseId === context.exercise.id)
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0]
    setWeight(kgToDisplay(previous?.weightKg ?? 0, settings.unit))
    // Intentional: reset only when the focus set changes, not on every log tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextKey])

  const nextCursor = day && cursor ? getNextCursor(day, cursor) : null
  const nextContext = day && nextCursor ? getContextAt(day, nextCursor) : null
  const nextLabel = nextContext
    ? `${nextContext.pair.label}${nextContext.exerciseIndex + 1} · ${nextContext.exercise.name}`
    : undefined

  if (!session && !missing) return <LoadingScreen />
  if (!session) return <MissingSession />
  if (!day) return <MissingSession />

  const weightStepKg = context?.exercise.equipment === 'dumbbell' ? 2 : context?.exercise.equipment === 'machine' ? 5 : 2.5
  const weightStep = stepInUnit(weightStepKg, settings.unit)
  const completedSets = session.totalSets
  const totalSets = sequence.length
  const progressValue = totalSets > 0 ? completedSets / totalSets : 0
  const lastSetLog = currentExerciseLogs.sort((a, b) => b.setNumber - a.setNumber)[0]

  const beginRest = (seconds: number, label: string, kind: 'transition' | 'pair' | 'manual', nextUp?: string) => {
    setRestNextLabel(nextUp)
    startRest(seconds, label, kind)
  }

  const handleLog = async () => {
    if (!context || !cursor || logging) return
    setLogging(true)
    try {
      await unlockAudio()
      await logSet({
        session,
        context,
        actualReps,
        weightKg: displayToKg(weight, settings.unit),
      })
      const plan = restAfterStep(day, cursor)
      const next = await advanceSessionCursor(session.id, day, cursor)
      if (settings.soundEnabled) playSetLogged()
      if (settings.vibrationEnabled) vibrate(24)

      if (next) {
        if (plan && settings.autoStartRest) {
          const upcomingCursor = getNextCursor(day, cursor)
          const upcoming = upcomingCursor ? getContextAt(day, upcomingCursor) : null
          const upcomingLabel = upcoming
            ? `${upcoming.pair.label}${upcoming.exerciseIndex + 1} · ${upcoming.exercise.name}`
            : undefined
          beginRest(plan.seconds, plan.label, plan.kind, upcomingLabel)
        }
        if (actualReps < context.programSet.targetReps) {
          toast('Below target logged', {
            description: `${context.exercise.name}: ${actualReps} of ${context.programSet.targetReps}. Adjust next round.`,
            tone: 'warning',
            duration: 2600,
          })
        }
      }
    } catch (error) {
      console.error(error)
      toast('Set not saved', { tone: 'danger', description: 'Try again — your previous sets are safe.' })
    } finally {
      setLogging(false)
    }
  }

  const startManualRest = async () => {
    await unlockAudio()
    beginRest(settings.defaultRestSec, 'Manual rest', 'manual', nextLabel)
  }

  const leaveSession = () => {
    stopRest()
    navigate('/')
  }

  const finishEarly = () => {
    stopRest()
    navigate(`/workout/${session.id}/summary`)
  }

  const discard = async () => {
    if (!confirmDiscard) {
      setConfirmDiscard(true)
      return
    }
    try {
      stopRest()
      await discardWorkout(session.id)
      toast('Session discarded', { tone: 'default' })
      navigate('/')
    } catch {
      toast('Could not discard session', { tone: 'danger' })
    }
  }

  return (
    <div className="grain flex min-h-dvh flex-col bg-void">
      <header className="sticky top-0 z-40 border-b border-white/[0.055] bg-ink/90 pt-[var(--safe-top)] backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => setExitOpen(true)}
            aria-label="Exit session"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/[0.07] bg-white/[0.025] text-muted transition hover:text-chalk"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-400/75">
              {day.title}
              {pair ? ` · Pair ${pair.label}` : ''}
            </p>
            <p className="mt-0.5 text-[9px] text-faint">
              {completedSets} of {totalSets} sets · {progress.current > 0 ? `focus ${progress.current}/${progress.total}` : 'ready'}
            </p>
          </div>
          <div className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.025] px-2.5">
            <Clock3 className="h-3 w-3 text-faint" />
            <span className="tabular font-display text-[12px] font-semibold text-chalk">{formatClock(elapsed)}</span>
          </div>
        </div>
        <ProgressBar value={progressValue} height="h-0.5" className="rounded-none bg-white/[0.04]" />
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-36 pt-5">
        <div className="flex items-center justify-between gap-2">
          {day.pairs.map((item, index) => {
            const total = item.exercises.reduce((sum, programSet) => sum + programSet.sets, 0)
            const done = logs.filter((log) => log.pairId === item.id).length
            const active = context?.pairIndex === index
            const finished = done >= total
            return (
              <div key={item.id} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex w-full items-center gap-1">
                  <span
                    className={cn(
                      'h-1 flex-1 rounded-full transition-colors',
                      finished ? 'bg-emerald-500/70' : active ? 'bg-emerald-400' : 'bg-white/[0.07]',
                    )}
                  />
                  <span
                    className={cn(
                      'grid h-5 w-5 shrink-0 place-items-center rounded-md border text-[8px] font-bold',
                      active
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                        : finished
                          ? 'border-emerald-500/20 bg-emerald-500/[0.07] text-emerald-400/60'
                          : 'border-white/[0.07] text-faint',
                    )}
                  >
                    {finished ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : item.label}
                  </span>
                  <span
                    className={cn(
                      'h-1 flex-1 rounded-full transition-colors',
                      finished ? 'bg-emerald-500/70' : 'bg-white/[0.07]',
                    )}
                  />
                </div>
                <span className={cn('text-[8px] uppercase tracking-[0.12em]', active ? 'text-emerald-300/80' : 'text-faint')}>
                  {done}/{total}
                </span>
              </div>
            )
          })}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-faint">
            <Layers3 className="h-3 w-3" />
            Pair {pair?.label} · Round {context?.setNumber} of {context?.programSet.sets}
          </span>
          {lastSetLog && (
            <span className="text-[9.5px] text-faint">
              Last: {lastSetLog.actualReps} reps{lastSetLog.weightKg > 0 ? ` · ${formatLoad(lastSetLog.weightKg, settings.unit)}` : ''}
            </span>
          )}
        </div>

        {context ? (
          <>
            <Card tone="glow" className="mt-2 p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'grid h-9 w-9 place-items-center rounded-xl border font-display text-[12px] font-semibold',
                      context.exerciseIndex === 0
                        ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                        : 'border-sky-400/25 bg-sky-400/[0.07] text-sky-300',
                    )}
                  >
                    {pair?.label}
                    {context.exerciseIndex + 1}
                  </span>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-faint">
                      {context.exercise.equipment} · {context.exercise.category}
                    </p>
                    <p className="text-[10px] text-muted">
                      {context.exerciseIndex === 0 ? 'Agonist' : 'Antagonist'} movement
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5" aria-label={`Set ${context.setNumber} of ${context.programSet.sets}`}>
                  {Array.from({ length: context.programSet.sets }).map((_, index) => (
                    <span
                      key={index}
                      className={cn(
                        'h-1.5 rounded-full transition-all',
                        index + 1 < context.setNumber
                          ? 'w-3 bg-emerald-400/80'
                          : index + 1 === context.setNumber
                            ? 'w-5 bg-emerald-400'
                            : 'w-1.5 bg-white/15',
                      )}
                    />
                  ))}
                </div>
              </div>

              <h1 className="mt-4 font-display text-[28px] font-semibold leading-[1.05] tracking-[-0.035em] text-chalk sm:text-[34px]">
                {context.exercise.name}
              </h1>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {context.exercise.primaryMuscles.map((muscle) => (
                  <span
                    key={muscle}
                    className="rounded-md border border-emerald-500/15 bg-emerald-500/[0.06] px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.05em] text-emerald-300/75"
                  >
                    {MUSCLES[muscle].shortLabel}
                  </span>
                ))}
                {context.exercise.secondaryMuscles.slice(0, 3).map((muscle) => (
                  <span
                    key={muscle}
                    className="rounded-md border border-sky-400/10 bg-sky-400/[0.03] px-1.5 py-0.5 text-[8.5px] font-medium uppercase tracking-[0.05em] text-sky-300/50"
                  >
                    {MUSCLES[muscle].shortLabel}
                  </span>
                ))}
              </div>

              <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
                <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400/60" />
                {context.exercise.cue}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-white/[0.06] bg-white/[0.022] p-3.5">
                  <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-faint">Target</p>
                  <p className="mt-2 font-display text-[38px] font-semibold leading-none tracking-[-0.04em] text-chalk/80">
                    {context.programSet.targetReps}
                    <span className="ml-1.5 text-[11px] font-medium tracking-normal text-faint">
                      {context.programSet.unit === 'seconds' ? 'sec' : 'reps'}
                    </span>
                  </p>
                  <p className="mt-1.5 text-[9px] text-faint">Prescribed</p>
                </div>
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.055] p-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-emerald-300/70">Actual</p>
                    <Gauge className="h-3 w-3 text-emerald-300/50" />
                  </div>
                  <div className="mt-2 flex items-center justify-center">
                    <Stepper
                      value={actualReps}
                      onChange={setActualReps}
                      min={0}
                      max={99}
                      size="md"
                      decrementLabel="Decrease actual reps"
                      incrementLabel="Increase actual reps"
                      className="justify-center"
                    />
                  </div>
                  <p className="mt-1.5 text-center text-[9px] text-emerald-200/35">Adjust after the set</p>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-3 rounded-2xl border border-white/[0.055] bg-white/[0.018] px-3.5 py-3">
                <div>
                  <p className="text-[10px] font-semibold text-chalk">Load</p>
                  <p className="text-[9px] text-faint">{weight > 0 ? 'Added weight' : 'Bodyweight / unloaded'}</p>
                </div>
                <Stepper
                  value={weight}
                  onChange={setWeight}
                  min={0}
                  max={maxLoad(settings.unit)}
                  step={weightStep}
                  size="sm"
                  suffix={settings.unit}
                  decrementLabel="Decrease weight"
                  incrementLabel="Increase weight"
                />
              </div>

              <div className="mt-3 flex items-start gap-2 rounded-xl border border-white/[0.045] bg-white/[0.015] px-3 py-2.5">
                <Info className="mt-0.5 h-3 w-3 shrink-0 text-faint" />
                <p className="text-[9.5px] leading-relaxed text-faint">
                  {context.exerciseIndex === 0
                    ? `After this set, switch straight to ${pair?.exercises[1] ? 'the antagonist' : 'the next set'}. Save the long rest for after both sides.`
                    : nextContext && nextContext.pairIndex !== context.pairIndex
                      ? `Close pair ${pair?.label} with this set. Rest ${pair?.restSec}s, then move on to pair ${nextContext.pair.label}.`
                      : `Close pair ${pair?.label} with this set. Rest ${pair?.restSec}s, then start the next round.`}
                </p>
              </div>

              {pair && pair.exercises.length > 1 && (
                <div className="mt-3 flex items-center gap-3 rounded-2xl border border-sky-400/10 bg-sky-400/[0.025] px-3.5 py-3">
                  <span className="grid h-7 w-7 place-items-center rounded-lg border border-sky-400/20 bg-sky-400/[0.06] text-[9px] font-bold text-sky-300">
                    {pair.label}
                    {context.exerciseIndex === 0 ? '2' : '1'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-sky-300/50">Pair partner</p>
                    <p className="truncate text-[11.5px] font-medium text-chalk/75">
                      {getExercise(pair.exercises[context.exerciseIndex === 0 ? 1 : 0]?.exerciseId ?? '')?.name ??
                        'Pair partner'}
                    </p>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-sky-300/30" />
                </div>
              )}
            </Card>

            {nextContext && (
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/[0.05] bg-white/[0.018] px-4 py-3">
                <span className="grid h-7 w-7 place-items-center rounded-lg border border-white/[0.07] text-[9px] font-bold text-faint">
                  {nextContext.pair.label}
                  {nextContext.exerciseIndex + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-faint">Up next</p>
                  <p className="truncate text-[11px] text-muted">
                    {nextContext.exercise.name} · {nextContext.programSet.targetReps} reps
                  </p>
                </div>
                <Zap className="h-3.5 w-3.5 text-emerald-400/40" />
              </div>
            )}
          </>
        ) : (
          <Card className="mt-2 p-8 text-center">
            <p className="font-display text-xl text-chalk">Completing session…</p>
            <p className="mt-2 text-[12px] text-muted">Routing to your summary.</p>
          </Card>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.065] bg-ink/92 px-4 pb-[calc(0.85rem+var(--safe-bottom))] pt-3 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-2.5">
          <Button
            variant="secondary"
            size="lg"
            onClick={() => void startManualRest()}
            aria-label="Start manual rest timer"
            className="shrink-0 px-4"
            icon={<Timer className="h-4 w-4" />}
          >
            <span className="hidden sm:inline">Rest</span>
          </Button>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={logging}
            onClick={() => void handleLog()}
            disabled={!context}
            icon={<Check className="h-4 w-4" strokeWidth={2.5} />}
          >
            Log set · {actualReps} {context?.programSet.unit === 'seconds' ? 'sec' : 'reps'}
          </Button>
        </div>
        <p className="mx-auto mt-2 hidden max-w-2xl text-center text-[9px] text-faint sm:block">
          {restEndAt ? 'Rest is running — stack +30s any time.' : 'Target is a guide, not a verdict. Log what you actually did.'}
        </p>
      </div>

      <RestOverlay nextLabel={restNextLabel ?? nextLabel} />

      <Modal
        open={exitOpen}
        onClose={() => {
          setExitOpen(false)
          setConfirmDiscard(false)
        }}
        title="Leave the flow?"
        description="Your session is saved after every set. You can resume it from Today."
      >
        <div className="space-y-2">
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            onClick={leaveSession}
            icon={<LogOut className="h-4 w-4" />}
          >
            Save & leave for later
          </Button>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={finishEarly}
            icon={<Flame className="h-4 w-4" />}
          >
            Finish now
          </Button>
          <Button
            variant={confirmDiscard ? 'danger' : 'ghost'}
            size="md"
            fullWidth
            onClick={() => void discard()}
            icon={<TriangleAlert className="h-4 w-4" />}
          >
            {confirmDiscard ? 'Tap again to discard this session' : 'Discard session'}
          </Button>
        </div>
        <p className="mt-4 text-center text-[9.5px] leading-relaxed text-faint">
          Discarding deletes every set from this session. Leaving keeps your progress and cursor.
        </p>
      </Modal>
    </div>
  )
}
