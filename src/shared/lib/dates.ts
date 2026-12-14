import {
  addDays,
  differenceInCalendarDays,
  eachDayOfInterval,
  format,
  isValid,
  parseISO,
  startOfDay,
  startOfWeek,
  subDays,
} from 'date-fns'

/** Local calendar key. Never use toISOString(): timezone drift breaks streaks. */
export function toDateKey(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd')
}

export function fromDateKey(key: string): Date {
  const parsed = parseISO(key)
  return isValid(parsed) ? startOfDay(parsed) : startOfDay(new Date())
}

export function todayKey(): string {
  return toDateKey(new Date())
}

export function addDaysKey(key: string, days: number): string {
  return toDateKey(addDays(fromDateKey(key), days))
}

export function daysAgoKey(days: number): string {
  return toDateKey(subDays(startOfDay(new Date()), days))
}

export function startOfWeekKey(date: Date = new Date()): string {
  return toDateKey(startOfWeek(date, { weekStartsOn: 1 }))
}

export function weekDays(date: Date = new Date()): Date[] {
  const start = startOfWeek(date, { weekStartsOn: 1 })
  return eachDayOfInterval({ start, end: addDays(start, 6) })
}

export function weekdayIndexMonday(date: Date = new Date()): number {
  return (date.getDay() + 6) % 7
}

export function relativeDayLabel(dateKey: string): string {
  const delta = differenceInCalendarDays(fromDateKey(dateKey), startOfDay(new Date()))
  if (delta === 0) return 'Today'
  if (delta === -1) return 'Yesterday'
  if (delta === 1) return 'Tomorrow'
  if (delta > 1 && delta < 7) return format(fromDateKey(dateKey), 'EEEE')
  return format(fromDateKey(dateKey), 'MMM d')
}

export function shortDate(dateKey: string): string {
  return format(fromDateKey(dateKey), 'EEE, MMM d')
}

export function longDate(dateKey: string): string {
  return format(fromDateKey(dateKey), 'EEEE, MMMM d')
}

export function monthShort(date: Date): string {
  return format(date, 'MMM')
}

export function dateRangeLabel(startKey: string, endKey: string): string {
  const start = fromDateKey(startKey)
  const end = fromDateKey(endKey)
  return `${format(start, 'MMM d')} – ${format(end, 'MMM d')}`
}
