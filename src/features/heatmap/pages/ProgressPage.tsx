import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowUpRight, CalendarCheck2, Dumbbell, Flame, Layers3, TrendingUp } from 'lucide-react'
import { PageHeader, Stat } from '@/shared/components/PageHeader'
import { Card } from '@/shared/components/Card'
import { SectionLabel } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { ProgressBar } from '@/shared/components/Progress'
import { ConsistencyHeatmap } from '../components/ConsistencyHeatmap'
import { BodyMap } from '@/features/3d-viewer/components/BodyMap'
import { getAllLogs, getAllSessions } from '@/db/repositories'
import {
  computeStreaks,
  consistencyPercent,
  muscleExposure,
} from '../domain/heatmap'
import { MUSCLES, type MuscleId } from '@/features/workout/domain/types'
import { daysAgoKey, shortDate } from '@/shared/lib/dates'
import { formatVolume, pluralize } from '@/shared/lib/utils'
import { useSettings } from '@/shared/hooks/useSettings'

export function ProgressPage() {
  const settings = useSettings()
  const data = useLiveQuery(
    async () => {
      const [sessions, logs] = await Promise.all([getAllSessions(), getAllLogs()])
      return { sessions, logs }
    },
    [],
    { sessions: [], logs: [] },
  )

  const { sessions, logs } = data
  const completed = sessions
    .filter((session) => session.status === 'completed')
    .sort((a, b) => b.date.localeCompare(a.date))
  const streak = useMemo(() => computeStreaks(logs), [logs])
  const consistency = useMemo(() => consistencyPercent(logs, 28), [logs])
  const volume = logs.reduce((sum, log) => sum + log.actualReps * log.weightKg, 0)

  const weekThreshold = daysAgoKey(6)
  const monthThreshold = daysAgoKey(27)
  const weekLogs = logs.filter((log) => log.date >= weekThreshold)
  const monthLogs = logs.filter((log) => log.date >= monthThreshold)

  const weekExposure = useMemo(() => muscleExposure(weekLogs), [weekLogs])
  const monthExposure = useMemo(() => muscleExposure(monthLogs), [monthLogs])

  const validMuscles = new Set<string>(Object.keys(MUSCLES))
  const mapPrimary = weekExposure
    .filter((entry) => validMuscles.has(entry.muscle))
    .slice(0, 4)
    .map((entry) => entry.muscle as MuscleId)
  const mapSecondary = weekExposure
    .filter((entry) => validMuscles.has(entry.muscle))
    .slice(4, 10)
    .map((entry) => entry.muscle as MuscleId)

  const maxExposure = Math.max(1, ...monthExposure.map((entry) => entry.count))

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Progress"
        title="Consistency takes shape."
        description="Fifty-two weeks of work, shaded one day at a time. Recovery entries count as activity; only loaded sets add volume."
        actions={
          <Link to="/">
            <Button variant="ghost" icon={<ArrowUpRight className="h-4 w-4" />}>
              Today
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat
          label="Current streak"
          value={streak.current}
          suffix={streak.current === 1 ? 'day' : 'days'}
          icon={<Flame className="h-3.5 w-3.5" />}
          hint={streak.current === 0 ? 'Log today to start one' : `Best run: ${streak.best} days`}
        />
        <Stat
          label="28-day consistency"
          value={`${consistency}%`}
          icon={<CalendarCheck2 className="h-3.5 w-3.5" />}
          hint="Days with activity"
        />
        <Stat
          label="Sets all-time"
          value={logs.length}
          icon={<Layers3 className="h-3.5 w-3.5" />}
          hint={`${pluralize(completed.length, 'session')} completed`}
        />
        <Stat
          label="Volume moved"
          value={volume > 0 ? formatVolume(volume, settings.unit) : '—'}
          icon={<TrendingUp className="h-3.5 w-3.5" />}
          hint={volume > 0 ? 'Across all loaded sets' : 'Add load to track volume'}
        />
      </div>

      <Card className="p-5 sm:p-6">
        <ConsistencyHeatmap logs={logs} sessions={sessions} />
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr_0.95fr]">
        <div className="space-y-3">
          <BodyMap
            primaryMuscles={mapPrimary}
            secondaryMuscles={mapSecondary}
            title="Weekly map"
            subtitle="Set exposure · last 7 days"
            badge="7 days"
            height="h-[400px] sm:h-[440px]"
          />
          {weekExposure.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {weekExposure.slice(0, 6).map((entry) => (
                <span
                  key={entry.muscle}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/15 bg-emerald-500/[0.05] px-2.5 py-1 text-[9px] font-semibold text-emerald-200/70"
                >
                  {MUSCLES[entry.muscle as MuscleId]?.shortLabel ?? entry.muscle}
                  <span className="text-emerald-300/40">{entry.count}</span>
                </span>
              ))}
            </div>
          )}
          {weekLogs.length === 0 && (
            <Card className="p-4">
              <p className="text-[11px] leading-relaxed text-muted">
                No sets in the last seven days. The map will light up as you train — emerald for prime movers, cyan
                for the supporting chain.
              </p>
              <Link to="/" className="mt-3 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
                Start a session <ArrowUpRight className="h-3 w-3" />
              </Link>
            </Card>
          )}
        </div>

        <Card className="flex flex-col p-5 sm:p-6">
          <div>
            <SectionLabel>Muscle balance</SectionLabel>
            <p className="mt-1 font-display text-lg font-semibold tracking-[-0.02em] text-chalk">
              Last 28 days
            </p>
            <p className="mt-1.5 text-[10px] text-faint">Primary + half-credit synergists</p>
          </div>

          {monthExposure.length === 0 ? (
            <p className="mt-5 flex-1 rounded-xl border border-dashed border-white/[0.08] px-4 py-8 text-center text-[11px] text-faint">
              Train a few sessions and your distribution will appear here.
            </p>
          ) : (
            <div className="mt-5 flex flex-1 flex-col justify-between gap-3">
              {monthExposure.slice(0, 8).map((entry, index) => (
                <div key={entry.muscle} className="flex items-center gap-3">
                  <span className="w-[84px] shrink-0 text-[10px] font-medium text-muted">
                    {MUSCLES[entry.muscle as MuscleId]?.label ?? entry.muscle}
                  </span>
                  <ProgressBar
                    value={entry.count / maxExposure}
                    height="h-1.5"
                    className="flex-1"
                    indicatorClassName={index < 3 ? 'bg-emerald-400' : index < 6 ? 'bg-emerald-500/70' : 'bg-sky-400/50'}
                  />
                  <span className="tabular w-7 text-right text-[9px] font-semibold text-faint">{entry.count}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="flex flex-col p-5">
          <SectionLabel>Training days</SectionLabel>
          <p className="mt-1 font-display text-lg font-semibold tracking-[-0.02em] text-chalk">
            {streak.activeDays} days on record
          </p>
          <div className="mt-4 flex-1 space-y-2">
            {completed
              .filter((session) => session.kind !== 'rest')
              .slice(0, 5)
              .map((session) => (
                <Link
                  key={session.id}
                  to={`/workout/${session.id}/summary`}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.045] bg-white/[0.015] px-3 py-2.5 transition hover:border-emerald-500/20"
                >
                  <span className="grid h-7 w-7 place-items-center rounded-lg border border-white/[0.06] text-faint">
                    <Dumbbell className="h-3 w-3" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-semibold text-chalk">{session.dayTitle}</p>
                    <p className="text-[9px] text-faint">
                      {shortDate(session.date)} · {pluralize(session.totalSets, 'set')}
                    </p>
                  </div>
                  <span className="text-[9px] font-semibold text-muted">
                    {session.totalVolumeKg > 0 ? formatVolume(session.totalVolumeKg, settings.unit) : 'BW'}
                  </span>
                </Link>
              ))}
            {completed.length === 0 && (
              <p className="rounded-xl border border-dashed border-white/[0.08] px-4 py-6 text-center text-[10px] text-faint">
                No completed sessions yet.
              </p>
            )}
          </div>
        </Card>
      </div>

      <p className="text-center text-[9px] text-faint">
        Heatmap shading: 1–9 sets · 10–19 · 20–29 · 30+. Everything stays on this device.
      </p>
    </div>
  )
}
