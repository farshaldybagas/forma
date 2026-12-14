import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { CalendarDays, ChevronRight } from 'lucide-react'
import {
  buildHeatmap,
  type DayLogLike,
  type DaySessionLike,
} from '../domain/heatmap'
import { cn } from '@/shared/lib/utils'
import { fromDateKey } from '@/shared/lib/dates'
import { pluralize } from '@/shared/lib/utils'

const LEVEL_CLASSES: Record<number, string> = {
  0: 'bg-white/[0.045] hover:bg-white/[0.09]',
  1: 'bg-emerald-950 hover:bg-emerald-900',
  2: 'bg-emerald-800 hover:bg-emerald-700',
  3: 'bg-emerald-600 hover:bg-emerald-500',
  4: 'bg-emerald-400 hover:bg-emerald-300',
}

const WEEKDAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun']

export function ConsistencyHeatmap({
  logs,
  sessions = [],
  weeks = 52,
}: {
  logs: DayLogLike[]
  sessions?: DaySessionLike[]
  weeks?: number
}) {
  const data = useMemo(() => buildHeatmap(logs, { weeks, sessions }), [logs, sessions, weeks])
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const selected = useMemo(
    () => data.weeks.flatMap((week) => week.days).find((day) => day.key === selectedKey),
    [data, selectedKey],
  )

  const gridTemplateColumns = `2rem repeat(${data.weeks.length}, minmax(0, 1fr))`

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-faint">52-week matrix</p>
          <p className="mt-1 font-display text-lg font-semibold tracking-[-0.02em] text-chalk">
            {data.activeDays} active {data.activeDays === 1 ? 'day' : 'days'}
            <span className="ml-2 text-[11px] font-medium text-faint">· {pluralize(data.totalSets, 'set')}</span>
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[9px] text-faint">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span key={level} className={cn('h-[9px] w-[9px] rounded-[2px]', LEVEL_CLASSES[level])} />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="no-scrollbar overflow-x-auto pb-1">
        <div className="min-w-[740px]">
          <div className="grid pb-1.5 pl-0" style={{ gridTemplateColumns }}>
            {data.weeks.map((week, index) =>
              week.monthLabel ? (
                <span
                  key={`${week.key}-month`}
                  className="whitespace-nowrap text-[8px] font-semibold uppercase tracking-[0.04em] text-faint"
                  style={{ gridColumn: index + 2, gridRow: 1 }}
                >
                  {week.monthLabel}
                </span>
              ) : null,
            )}
          </div>

          <div className="grid gap-[3px]" style={{ gridTemplateColumns }}>
            {WEEKDAY_LABELS.map((label, index) => (
              <span
                key={`${label}-${index}`}
                className="flex h-full items-center justify-end pr-1.5 text-[8px] font-medium text-faint"
                style={{ gridColumn: 1, gridRow: index + 1 }}
              >
                {label}
              </span>
            ))}

            {data.weeks.map((week, weekIndex) =>
              week.days.map((day, dayIndex) => (
                <button
                  key={day.key}
                  type="button"
                  disabled={day.isFuture}
                  onClick={() => setSelectedKey(selectedKey === day.key ? null : day.key)}
                  title={`${format(day.date, 'EEE, MMM d, yyyy')} · ${pluralize(day.count, 'set')}`}
                  aria-label={`${format(day.date, 'MMMM d, yyyy')}: ${pluralize(day.count, 'set')}`}
                  style={{ gridColumn: weekIndex + 2, gridRow: dayIndex + 1 }}
                  className={cn(
                    'heat-cell aspect-square w-full rounded-[2px] transition-colors disabled:pointer-events-none disabled:opacity-0',
                    LEVEL_CLASSES[day.level],
                    day.isToday && 'ring-1 ring-white/50 ring-offset-1 ring-offset-void',
                    selectedKey === day.key && 'ring-2 ring-emerald-200 ring-offset-1 ring-offset-void',
                  )}
                />
              )),
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 min-h-[52px] rounded-xl border border-white/[0.055] bg-white/[0.02] px-3.5 py-2.5">
        {selected ? (
          <div className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center rounded-lg border border-emerald-500/15 bg-emerald-500/[0.06] text-emerald-300/80">
              <CalendarDays className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-chalk">{format(fromDateKey(selected.key), 'EEEE, MMMM d')}</p>
              <p className="mt-0.5 text-[9.5px] text-faint">
                {selected.count > 0
                  ? `${pluralize(selected.count, 'set')} logged${selected.sessions > 0 ? ` across ${pluralize(selected.sessions, 'session')}` : ''}`
                  : 'No sets logged'}
              </p>
            </div>
            <ChevronRight className="h-3.5 w-3.5 text-faint" />
          </div>
        ) : (
          <p className="flex h-full min-h-[32px] items-center gap-2 text-[10px] text-faint">
            <CalendarDays className="h-3.5 w-3.5" />
            Tap any square to inspect that day. Swipe sideways to travel the year.
          </p>
        )}
      </div>
    </div>
  )
}
