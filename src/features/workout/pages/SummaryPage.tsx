import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  Clock3,
  Dumbbell,
  Flame,
  Heart,
  Layers3,
  MessageSquare,
  Sparkles,
  TrendingUp,
  TriangleAlert,
} from 'lucide-react'
import { Button } from '@/shared/components/Button'
import { Card } from '@/shared/components/Card'
import { Badge, SectionLabel } from '@/shared/components/Badge'
import { LogoMark } from '@/shared/components/Logo'
import { useSession, useSessionLogs } from '@/shared/hooks/useLiveData'
import { useSettings } from '@/shared/hooks/useSettings'
import { useElapsedSeconds } from '@/shared/hooks/useNow'
import { discardWorkout, finishWorkout } from '@/db/repositories'
import { getProgramDay } from '../data/program'
import { MUSCLES } from '../domain/types'
import { toast } from '@/shared/store/toastStore'
import { cn, formatClock, formatDurationWords, formatVolume } from '@/shared/lib/utils'
import { formatLoad } from '@/shared/lib/weight'
import { shortDate } from '@/shared/lib/dates'

const FEELINGS = [
  { value: 1, label: 'Rough', tone: 'text-red-300 border-red-400/25 bg-red-400/10' },
  { value: 2, label: 'Flat', tone: 'text-amber-300 border-amber-400/25 bg-amber-400/10' },
  { value: 3, label: 'Okay', tone: 'text-chalk border-white/20 bg-white/[0.07]' },
  { value: 4, label: 'Strong', tone: 'text-emerald-300 border-emerald-400/25 bg-emerald-400/10' },
  { value: 5, label: 'Prime', tone: 'text-sky-300 border-sky-400/25 bg-sky-400/10' },
]

export function SummaryPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const session = useSession(sessionId)
  const logs = useSessionLogs(sessionId) ?? []
  const settings = useSettings()
  const elapsed = useElapsedSeconds(session?.startedAt, session?.status === 'active')
  const [notes, setNotes] = useState('')
  const [feeling, setFeeling] = useState<number | undefined>()
  const [saving, setSaving] = useState(false)
  const [disarding, setDisarding] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const initialized = useRef(false)

  useEffect(() => {
    if (!session || initialized.current) return
    initialized.current = true
    setNotes(session.notes ?? '')
    setFeeling(session.feeling)
  }, [session])

  const day = session ? getProgramDay(session.dayId) : undefined

  const grouped = useMemo(() => {
    const map = new Map<
      string,
      { name: string; sets: number; reps: number; weight: number; volume: number; pairLabel: string }
    >()
    logs.forEach((log) => {
      if (log.isRecovery) return
      const existing = map.get(log.exerciseId)
      if (existing) {
        existing.sets += 1
        existing.reps += log.actualReps
        existing.weight = Math.max(existing.weight, log.weightKg)
        existing.volume += log.actualReps * log.weightKg
      } else {
        map.set(log.exerciseId, {
          name: log.exerciseName,
          sets: 1,
          reps: log.actualReps,
          weight: log.weightKg,
          volume: log.actualReps * log.weightKg,
          pairLabel: log.pairLabel,
        })
      }
    })
    return Array.from(map.values())
  }, [logs])

  const volume = logs.reduce((sum, log) => sum + log.actualReps * log.weightKg, 0)
  const primaryMuscles = Array.from(new Set(logs.flatMap((log) => log.primaryMuscles)))
  const duration = session?.status === 'completed' ? (session.durationSec ?? 0) : elapsed
  const isCompleted = session?.status === 'completed'
  const isRecovery = session?.kind !== 'strength'

  if (!session) {
    return (
      <div className="grid min-h-dvh place-items-center bg-void p-6 text-center">
        <div>
          <TriangleAlert className="mx-auto h-6 w-6 text-amber-300" />
          <h1 className="mt-3 font-display text-2xl font-semibold text-chalk">Summary unavailable</h1>
          <p className="mt-2 text-[12px] text-muted">This session is no longer on the device.</p>
          <Link to="/">
            <Button className="mt-5">Back to today</Button>
          </Link>
        </div>
      </div>
    )
  }

  const save = async () => {
    setSaving(true)
    try {
      await finishWorkout(session.id, {
        notes: notes.trim() || undefined,
        feeling,
        durationSec: Math.max(1, elapsed),
      })
      toast('Session saved', {
        description: `${session.dayTitle} · ${logs.length} sets logged.`,
        tone: 'success',
      })
      navigate('/', { replace: true })
    } catch {
      toast('Could not save session', { tone: 'danger' })
    } finally {
      setSaving(false)
    }
  }

  const discard = async () => {
    if (!confirmDiscard) {
      setConfirmDiscard(true)
      return
    }
    setDisarding(true)
    try {
      await discardWorkout(session.id)
      toast('Empty session discarded')
      navigate('/', { replace: true })
    } catch {
      toast('Could not discard session', { tone: 'danger' })
    } finally {
      setDisarding(false)
    }
  }

  return (
    <div className="grain min-h-dvh bg-void pb-10">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-5 pb-4 pt-[calc(1rem+var(--safe-top))]">
        <Link to="/" aria-label="Back to today" className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-faint transition hover:text-chalk">
          <LogoMark className="h-7 w-7" />
          Forma
        </Link>
        {!isCompleted && (
          <Link to="/" className="text-[10px] text-faint transition hover:text-chalk">
            Close
          </Link>
        )}
      </header>

      <main className="mx-auto w-full max-w-2xl px-4 sm:px-5">
        <div className="flex flex-col items-center text-center">
          <div className="relative">
            <span className="absolute inset-0 animate-pulse-soft rounded-full bg-emerald-500/20 blur-2xl" />
            <span className="relative grid h-16 w-16 place-items-center rounded-full border border-emerald-400/30 bg-emerald-500/10 text-emerald-300">
              <Check className="h-7 w-7" strokeWidth={2.5} />
            </span>
          </div>
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400/80">
            {isCompleted ? 'Session logged' : 'Wrap-up'}
          </p>
          <h1 className="mt-2 font-display text-[36px] font-semibold leading-none tracking-[-0.04em] text-chalk">
            {session.dayTitle}
          </h1>
          <p className="mt-2 text-[11px] text-muted">
            {shortDate(session.date)}
            {day ? ` · ${day.focus}` : ''}
          </p>
          {isCompleted && (
            <div className="mt-3">
              <Badge tone="emerald">
                <Check className="h-2.5 w-2.5" /> Saved locally
              </Badge>
            </div>
          )}
        </div>

        <div className="mt-7 grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.022] p-3.5 text-center">
            <Clock3 className="mx-auto h-3.5 w-3.5 text-faint" />
            <p className="mt-2 tabular font-display text-xl font-semibold text-chalk">{formatClock(duration)}</p>
            <p className="mt-0.5 text-[8.5px] font-bold uppercase tracking-[0.12em] text-faint">Duration</p>
          </div>
          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.022] p-3.5 text-center">
            <Layers3 className="mx-auto h-3.5 w-3.5 text-faint" />
            <p className="mt-2 tabular font-display text-xl font-semibold text-chalk">{logs.length}</p>
            <p className="mt-0.5 text-[8.5px] font-bold uppercase tracking-[0.12em] text-faint">Sets</p>
          </div>
          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.022] p-3.5 text-center">
            <TrendingUp className="mx-auto h-3.5 w-3.5 text-faint" />
            <p className="mt-2 tabular font-display text-xl font-semibold text-chalk">
              {volume > 0 ? formatVolume(volume, settings.unit) : '—'}
            </p>
            <p className="mt-0.5 text-[8.5px] font-bold uppercase tracking-[0.12em] text-faint">Volume</p>
          </div>
        </div>

        {primaryMuscles.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            {primaryMuscles.map((muscle) => (
              <span
                key={muscle}
                className="rounded-full border border-emerald-500/15 bg-emerald-500/[0.05] px-2.5 py-1 text-[9px] font-semibold text-emerald-300/70"
              >
                {MUSCLES[muscle].shortLabel}
              </span>
            ))}
          </div>
        )}

        {!isCompleted && (
          <Card className="mt-6 p-5">
            <SectionLabel>How did it feel?</SectionLabel>
            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {FEELINGS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFeeling((current) => (current === option.value ? undefined : option.value))}
                  aria-pressed={feeling === option.value}
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-xl border px-1 py-2.5 text-[9px] font-semibold transition',
                    feeling === option.value
                      ? option.tone
                      : 'border-white/[0.06] bg-white/[0.02] text-faint hover:border-white/15 hover:text-muted',
                  )}
                >
                  <span className="font-display text-[13px]">{option.value}</span>
                  {option.label}
                </button>
              ))}
            </div>

            <div className="mt-5">
              <label htmlFor="session-notes" className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.15em] text-faint">
                <MessageSquare className="h-3 w-3" /> Notes
              </label>
              <textarea
                id="session-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                maxLength={600}
                rows={3}
                placeholder="One thing that felt strong. One thing to adjust next time."
                className="mt-2 w-full resize-none rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-3 text-[12px] leading-relaxed text-chalk placeholder:text-faint/70 focus:border-emerald-500/35 focus:bg-white/[0.035] focus:outline-none"
              />
              <p className="mt-1 text-right text-[9px] text-faint">{notes.length}/600</p>
            </div>
          </Card>
        )}

        {isCompleted && (session.notes || session.feeling) && (
          <Card className="mt-6 p-5">
            <div className="flex items-center justify-between">
              <SectionLabel>Session notes</SectionLabel>
              {session.feeling && (
                <Badge tone="emerald">
                  <Heart className="h-2.5 w-2.5" /> {FEELINGS.find((f) => f.value === session.feeling)?.label}
                </Badge>
              )}
            </div>
            {session.notes ? (
              <p className="mt-3 text-[12px] leading-relaxed text-muted">{session.notes}</p>
            ) : (
              <p className="mt-3 text-[11px] italic text-faint">No notes for this session.</p>
            )}
          </Card>
        )}

        <Card className="mt-4 p-5">
          <div className="flex items-center justify-between">
            <div>
              <SectionLabel>{isRecovery ? 'Recovery check-in' : 'Exercise breakdown'}</SectionLabel>
              <p className="mt-1 font-display text-lg font-semibold tracking-[-0.02em] text-chalk">
                {logs.length} {isRecovery ? (logs.length === 1 ? 'habit' : 'habits') : logs.length === 1 ? 'set' : 'sets'}
              </p>
            </div>
            {day && <Badge tone="neutral">{day.kind}</Badge>}
          </div>

          <div className="mt-4 space-y-2">
            {grouped.length === 0 && logs.length === 0 && (
              <p className="rounded-xl border border-dashed border-white/[0.08] px-4 py-6 text-center text-[11px] text-faint">
                No sets were logged. Save is disabled — discard instead.
              </p>
            )}
            {grouped.map((item) => (
              <div key={item.name} className="flex items-center gap-3 rounded-xl border border-white/[0.045] bg-white/[0.018] px-3.5 py-3">
                <span className="grid h-7 w-7 place-items-center rounded-lg border border-emerald-500/15 bg-emerald-500/[0.06] text-[9px] font-bold text-emerald-300/70">
                  {item.pairLabel}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11.5px] font-medium text-chalk">{item.name}</p>
                  <p className="text-[9px] text-faint">
                    {item.sets} {item.sets === 1 ? 'set' : 'sets'} · {item.reps} total reps
                    {item.weight > 0 ? ` · ${formatLoad(item.weight, settings.unit)} top set` : ''}
                  </p>
                </div>
                {item.volume > 0 && (
                  <span className="tabular text-[10px] font-semibold text-muted">{formatVolume(item.volume, settings.unit)}</span>
                )}
              </div>
            ))}
            {logs.filter((log) => log.isRecovery).map((log) => (
              <div key={log.id} className="flex items-center gap-3 rounded-xl border border-sky-400/10 bg-sky-400/[0.02] px-3.5 py-3">
                <span className="grid h-7 w-7 place-items-center rounded-lg border border-sky-400/15 bg-sky-400/[0.05] text-[9px] font-bold text-sky-300/70">
                  {log.pairLabel}
                </span>
                <p className="text-[11.5px] font-medium text-chalk/80">{log.exerciseName}</p>
                <Check className="ml-auto h-3.5 w-3.5 text-emerald-400/60" />
              </div>
            ))}
          </div>
        </Card>

        <div className="mt-4 rounded-2xl border border-white/[0.05] bg-white/[0.015] p-4">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400/60" />
            <p className="text-[10.5px] leading-relaxed text-muted">
              {isRecovery
                ? 'Recovery entries count toward consistency, not training volume. The matrix shades by daily activity.'
                : duration < 1200
                  ? 'A short session still counts. Consistency compounds; perfect is not the requirement.'
                  : `You spent ${formatDurationWords(duration)} on the floor. Log it and let the adaptation happen.`}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          {isCompleted ? (
            <>
              <Button variant="primary" size="lg" fullWidth onClick={() => navigate('/')} icon={<ArrowLeft className="h-4 w-4" />}>
                Back to today
              </Button>
              <Button variant="secondary" size="lg" fullWidth onClick={() => navigate('/progress')} icon={<Flame className="h-4 w-4" />}>
                View progress
              </Button>
            </>
          ) : logs.length > 0 ? (
            <>
              <Button
                variant="primary"
                size="lg"
                fullWidth
                loading={saving}
                onClick={() => void save()}
                icon={<Check className="h-4 w-4" strokeWidth={2.5} />}
              >
                Save session
              </Button>
              <Link to="/" className="sm:w-auto">
                <Button variant="ghost" size="lg" fullWidth>
                  Keep training
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Button
                variant={confirmDiscard ? 'danger' : 'secondary'}
                size="lg"
                fullWidth
                loading={disarding}
                onClick={() => void discard()}
                icon={<TriangleAlert className="h-4 w-4" />}
              >
                {confirmDiscard ? 'Tap again to discard' : 'Discard empty session'}
              </Button>
              <Link to={`/workout/${session.id}`} className="sm:w-auto">
                <Button variant="primary" size="lg" fullWidth icon={<Dumbbell className="h-4 w-4" />}>
                  Back to session
                </Button>
              </Link>
            </>
          )}
        </div>
        <p className="mt-3 text-center text-[9px] text-faint">
          Saved to IndexedDB on this device. Nothing leaves unless you export a backup.
        </p>
      </main>
    </div>
  )
}
