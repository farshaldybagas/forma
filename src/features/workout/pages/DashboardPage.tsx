import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { format, parseISO } from 'date-fns'
import {
  ArrowUpRight,
  CalendarCheck2,
  ChevronRight,
  Clock3,
  Dumbbell,
  Flame,
  Layers3,
  Repeat2,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { PageHeader, Stat, EmptyState } from '@/shared/components/PageHeader'
import { Card } from '@/shared/components/Card'
import { Badge, SectionLabel } from '@/shared/components/Badge'
import { ProgressRing } from '@/shared/components/Progress'
import { Button } from '@/shared/components/Button'
import { getAllLogs, getAllSessions } from '@/db/repositories'
import { useActiveSession } from '@/shared/hooks/useLiveData'
import { getTodayDay } from '../data/program'
import { TodayHero } from '../components/TodayHero'
import { WeekStrip } from '../components/WeekStrip'
import { ActiveSessionBanner } from '../components/ActiveSessionBanner'
import { useSettings } from '@/shared/hooks/useSettings'
import { formatDurationWords, formatVolume, pluralize } from '@/shared/lib/utils'
import { relativeDayLabel, startOfWeekKey, todayKey } from '@/shared/lib/dates'
import type { WorkoutSession } from '../domain/types'

function greetingForHour(hour: number): string {
  if (hour < 5) return 'Still up'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function DashboardPage() {
  const settings = useSettings()
  const today = todayKey()
  const day = getTodayDay()
  const activeSession = useActiveSession()
  const weekStart = startOfWeekKey()

  const data = useLiveQuery(
    async () => {
      const [sessions, logs] = await Promise.all([getAllSessions(), getAllLogs()])
      return { sessions, logs }
    },
    [],
    { sessions: [] as WorkoutSession[], logs: [] },
  )

  const { sessions, logs } = data
  const completed = sessions.filter((session) => session.status === 'completed')
  const completedToday = completed.find((session) => session.date === today && session.dayId === day.id)
  const weekLogs = logs.filter((log) => log.date >= weekStart)
  const weekSets = weekLogs.length
  const weekVolume = weekLogs.reduce((sum, log) => sum + log.actualReps * log.weightKg, 0)
  const weekStrength = completed.filter((session) => session.date >= weekStart && session.kind === 'strength').length
  const weekGoal = 4
  const weekProgress = Math.min(1, weekStrength / weekGoal)
  const recent = completed
    .filter((session) => session.kind !== 'rest')
    .sort((a, b) => (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt))
    .slice(0, 4)

  const firstName = settings.displayName.split(/\s+/)[0] || 'Athlete'
  const greeting = greetingForHour(new Date().getHours())

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Today"
        title={`${greeting}, ${firstName}.`}
        description={
          activeSession
            ? 'A session is waiting for you. Every set is already saved on this device.'
            : day.kind === 'strength'
              ? `${day.title} is on deck. Alternate the pair, rest, repeat.`
              : `${day.title} today. Recovery is part of the program.`
        }
        actions={
          <Link to="/program" className="hidden sm:block">
            <Button variant="ghost" icon={<Layers3 className="h-4 w-4" />}>
              Full program
            </Button>
          </Link>
        }
      />

      {activeSession && <ActiveSessionBanner session={activeSession} />}

      <TodayHero day={day} activeSession={activeSession} completedToday={completedToday} />

      <WeekStrip sessions={completed} activeSession={activeSession} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card tone="flat" className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-faint">Weekly rhythm</p>
              <p className="mt-2 font-display text-2xl font-semibold leading-none text-chalk">
                {weekStrength}
                <span className="ml-1 text-[11px] font-medium text-faint">/ {weekGoal} lifts</span>
              </p>
            </div>
            <ProgressRing progress={weekProgress} size={48} stroke={4} className="shrink-0">
              <span className="text-[9px] font-bold text-emerald-300">{Math.round(weekProgress * 100)}%</span>
            </ProgressRing>
          </div>
          <p className="mt-3 text-[10px] text-faint">
            {weekStrength >= weekGoal ? 'Target hit — anything else is a bonus.' : `${weekGoal - weekStrength} more to hit the week.`}
          </p>
        </Card>

        <Stat
          label="Sets this week"
          value={weekSets}
          icon={<Dumbbell className="h-3.5 w-3.5" />}
          hint={`${pluralize(completed.filter((session) => session.date >= weekStart).length, 'session')} logged`}
        />
        <Stat
          label="Load moved"
          value={weekVolume > 0 ? formatVolume(weekVolume, settings.unit) : '—'}
          icon={<TrendingUp className="h-3.5 w-3.5" />}
          hint="Reps × load this week"
        />
        <Stat
          label="Cycle position"
          value={`${day.weekday + 1}`}
          suffix="/ 7"
          icon={<Flame className="h-3.5 w-3.5" />}
          hint={`${day.title} · ${day.kind}`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
        <Card className="p-0">
          <div className="flex items-center justify-between px-5 pb-1 pt-5">
            <div>
              <SectionLabel>Recent work</SectionLabel>
              <p className="mt-1 font-display text-lg font-semibold tracking-[-0.02em] text-chalk">Last sessions</p>
            </div>
            <Link to="/progress" className="text-[10px] font-semibold text-emerald-300/80 transition hover:text-emerald-300">
              View progress
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="p-5 pt-3">
              <EmptyState
                icon={<CalendarCheck2 className="h-5 w-5" />}
                title="Your log is a blank slate"
                description="Finish your first session and it will appear here. Everything is saved locally after each set."
                className="border-white/[0.06] py-9"
              />
            </div>
          ) : (
            <div className="divide-y divide-white/[0.045] px-2 pb-2">
              {recent.map((session) => {
                const duration = session.durationSec ?? 0
                return (
                  <Link
                    key={session.id}
                    to={`/workout/${session.id}/summary`}
                    className="group flex items-center gap-3 rounded-2xl px-3 py-3.5 transition hover:bg-white/[0.03]"
                  >
                    <div className="grid h-10 w-12 shrink-0 flex-col place-items-center rounded-xl border border-white/[0.06] bg-white/[0.025]">
                      <span className="text-[8px] font-bold uppercase tracking-[0.1em] text-emerald-300/70">
                        {format(parseISO(session.date), 'MMM')}
                      </span>
                      <span className="tabular font-display text-sm font-semibold leading-none text-chalk">
                        {format(parseISO(session.date), 'd')}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-[13px] font-semibold text-chalk">{session.dayTitle}</p>
                        {session.kind !== 'strength' && (
                          <Badge tone="sky" className="hidden sm:inline-flex">
                            {session.kind}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-[10px] text-faint">
                        {relativeDayLabel(session.date)} · {session.totalSets} sets
                        {duration ? ` · ${formatDurationWords(duration)}` : ''}
                        {session.totalVolumeKg > 0 ? ` · ${formatVolume(session.totalVolumeKg, settings.unit)}` : ''}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-faint transition group-hover:translate-x-0.5 group-hover:text-emerald-300" />
                  </Link>
                )
              })}
            </div>
          )}
        </Card>

        <Card tone="raised" className="relative overflow-hidden p-5">
          <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-emerald-500/[0.06] blur-2xl" />
          <div className="relative">
            <SectionLabel>Method</SectionLabel>
            <h3 className="mt-1 font-display text-xl font-semibold tracking-[-0.025em] text-chalk">
              Opposites attract progress.
            </h3>
            <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
              Each round alternates two opposing movements. As one muscle works, its antagonist recovers — so you
              spend rest time on the other side instead of standing still.
            </p>
            <div className="mt-4 space-y-2">
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/15 bg-emerald-500/[0.05] px-3 py-2.5">
                <span className="grid h-6 w-6 place-items-center rounded-lg bg-emerald-500/15 text-[9px] font-bold text-emerald-300">
                  A1
                </span>
                <span className="text-[11px] text-emerald-100/70">Prime mover</span>
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </div>
              <div className="ml-5 flex items-center gap-2 text-[9px] text-faint">
                <Repeat2 className="h-3 w-3" /> alternate, no long pause
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-sky-400/15 bg-sky-400/[0.04] px-3 py-2.5">
                <span className="grid h-6 w-6 place-items-center rounded-lg bg-sky-400/10 text-[9px] font-bold text-sky-300">
                  A2
                </span>
                <span className="text-[11px] text-sky-100/70">Opposing chain</span>
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-sky-400" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 border-t border-white/[0.055] pt-3 text-[10px] text-faint">
              <Sparkles className="h-3 w-3 text-emerald-400/70" />
              Same work. Less standing around.
            </div>
          </div>
        </Card>
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-white/[0.055] bg-white/[0.018] px-4 py-3 text-[10px] text-faint">
        <span className="inline-flex items-center gap-1.5">
          <Clock3 className="h-3 w-3" /> Local-first · {sessions.length} sessions stored on this device
        </span>
        <Link to="/progress" className="inline-flex items-center gap-1 font-semibold text-emerald-300/70 transition hover:text-emerald-300">
          Consistency <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  )
}
