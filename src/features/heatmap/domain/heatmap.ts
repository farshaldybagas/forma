import { addDays, addWeeks, differenceInCalendarDays, format, startOfDay, startOfWeek, subWeeks } from 'date-fns'
import { toDateKey, todayKey } from '@/shared/lib/dates'

export type HeatLevel = 0 | 1 | 2 | 3 | 4

export interface HeatmapDay {
  key: string
  date: Date
  count: number
  level: HeatLevel
  isToday: boolean
  isFuture: boolean
  sessions: number
}

export interface HeatmapWeek {
  key: string
  days: HeatmapDay[]
  monthLabel?: string
}

export interface HeatmapData {
  weeks: HeatmapWeek[]
  start: string
  end: string
  totalSets: number
  activeDays: number
}

export interface DayLogLike {
  date: string
}

export interface DaySessionLike {
  date: string
  status: string
}

export function heatLevel(count: number): HeatLevel {
  if (count <= 0) return 0
  if (count < 10) return 1
  if (count < 20) return 2
  if (count < 30) return 3
  return 4
}

export function buildHeatmap(
  logs: DayLogLike[],
  options: { weeks?: number; endDate?: Date; sessions?: DaySessionLike[] } = {},
): HeatmapData {
  const weeksCount = options.weeks ?? 52
  const end = startOfDay(options.endDate ?? new Date())
  const currentWeekStart = startOfWeek(end, { weekStartsOn: 1 })
  const firstWeekStart = subWeeks(currentWeekStart, weeksCount - 1)
  const today = todayKey()

  const counts = new Map<string, number>()
  logs.forEach((log) => {
    counts.set(log.date, (counts.get(log.date) ?? 0) + 1)
  })

  const sessionCounts = new Map<string, number>()
  ;(options.sessions ?? []).forEach((session) => {
    if (session.status !== 'completed') return
    sessionCounts.set(session.date, (sessionCounts.get(session.date) ?? 0) + 1)
  })

  const weeks: HeatmapWeek[] = []
  let previousMonth = -1
  let lastLabelWeek = -10
  let totalSets = 0
  let activeDays = 0

  for (let weekIndex = 0; weekIndex < weeksCount; weekIndex += 1) {
    const weekStart = addWeeks(firstWeekStart, weekIndex)
    const days: HeatmapDay[] = []
    for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
      const date = addDays(weekStart, dayIndex)
      const key = toDateKey(date)
      const count = counts.get(key) ?? 0
      const isFuture = date.getTime() > end.getTime()
      if (!isFuture) {
        totalSets += count
        if (count > 0) activeDays += 1
      }
      days.push({
        key,
        date,
        count,
        level: isFuture ? 0 : heatLevel(count),
        isToday: key === today,
        isFuture,
        sessions: sessionCounts.get(key) ?? 0,
      })
    }

    const month = weekStart.getMonth()
    const monthChanged = month !== previousMonth
    // Keep month captions at least four weeks apart so they never collide.
    const monthLabel = monthChanged && weekIndex - lastLabelWeek >= 4 ? format(weekStart, 'MMM') : undefined
    if (monthLabel) lastLabelWeek = weekIndex
    previousMonth = month

    weeks.push({ key: toDateKey(weekStart), days, monthLabel })
  }

  return {
    weeks,
    start: toDateKey(firstWeekStart),
    end: toDateKey(end),
    totalSets,
    activeDays,
  }
}

export interface StreakInfo {
  current: number
  best: number
  activeDays: number
}

export function computeStreaks(logs: DayLogLike[], endDate: Date = new Date()): StreakInfo {
  const active = new Set(logs.filter((log) => log.date).map((log) => log.date))
  const end = startOfDay(endDate)
  const endKey = toDateKey(end)

  let current = 0
  let cursor = active.has(endKey) ? end : addDays(end, -1)
  while (active.has(toDateKey(cursor))) {
    current += 1
    cursor = addDays(cursor, -1)
  }

  const sorted = Array.from(active).sort()
  let best = 0
  let run = 0
  let previous: Date | null = null
  sorted.forEach((key) => {
    const date = new Date(`${key}T00:00:00`)
    if (Number.isNaN(date.getTime())) return
    if (previous && differenceInCalendarDays(date, previous) === 1) run += 1
    else run = 1
    best = Math.max(best, run)
    previous = date
  })

  return { current, best, activeDays: active.size }
}

export function consistencyPercent(logs: DayLogLike[], days = 28, endDate: Date = new Date()): number {
  const start = addDays(startOfDay(endDate), -(days - 1))
  const active = new Set(
    logs
      .filter((log) => {
        const date = new Date(`${log.date}T00:00:00`)
        return date >= start
      })
      .map((log) => log.date),
  )
  return Math.round((active.size / days) * 100)
}

export function muscleExposure(
  logs: Array<{ primaryMuscles: string[]; secondaryMuscles: string[] }>,
): Array<{ muscle: string; count: number }> {
  const counts = new Map<string, number>()
  logs.forEach((log) => {
    log.primaryMuscles.forEach((muscle) => counts.set(muscle, (counts.get(muscle) ?? 0) + 2))
    log.secondaryMuscles.forEach((muscle) => counts.set(muscle, (counts.get(muscle) ?? 0) + 1))
  })
  return Array.from(counts.entries())
    .map(([muscle, count]) => ({ muscle, count }))
    .sort((a, b) => b.count - a.count)
}
