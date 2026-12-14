import { Link } from 'react-router-dom'
import { format, isSameDay } from 'date-fns'
import { Check, Moon, Sparkles } from 'lucide-react'
import type { WorkoutSession } from '../domain/types'
import { getDayByWeekday } from '../data/program'
import { cn } from '@/shared/lib/utils'
import { toDateKey, todayKey, weekDays } from '@/shared/lib/dates'

export function WeekStrip({
  sessions,
  activeSession,
}: {
  sessions: WorkoutSession[]
  activeSession?: WorkoutSession
}) {
  const today = new Date()
  const days = weekDays(today)
  const todayK = todayKey()

  return (
    <section aria-label="This week">
      <div className="mb-2.5 flex items-center justify-between">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-faint">This week</p>
        <p className="text-[10px] text-faint">{format(today, 'MMMM yyyy')}</p>
      </div>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {days.map((date) => {
          const key = toDateKey(date)
          const plan = getDayByWeekday((date.getDay() + 6) % 7)
          const daySessions = sessions.filter((session) => session.date === key && session.status === 'completed')
          const completed = daySessions.length > 0
          const isToday = isSameDay(date, today)
          const isFuture = key > todayK
          const isActive = activeSession?.date === key

          return (
            <Link
              key={key}
              to={`/day/${plan.slug}`}
              aria-label={`${format(date, 'EEEE')} · ${plan.title}${completed ? ' · completed' : ''}`}
              className={cn(
                'group relative flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-2.5 transition-all sm:py-3',
                isToday
                  ? 'border-emerald-500/35 bg-emerald-500/[0.07]'
                  : 'border-white/[0.055] bg-white/[0.022] hover:border-white/[0.11] hover:bg-white/[0.04]',
                isFuture && 'opacity-55',
              )}
            >
              <span
                className={cn(
                  'text-[8px] font-bold uppercase tracking-[0.14em]',
                  isToday ? 'text-emerald-300' : 'text-faint',
                )}
              >
                {format(date, 'EEE')}
              </span>
              <span
                className={cn(
                  'tabular font-display text-[17px] font-semibold leading-none',
                  isToday ? 'text-chalk' : 'text-muted',
                )}
              >
                {format(date, 'd')}
              </span>
              <span
                className={cn(
                  'mt-0.5 grid h-4 w-4 place-items-center rounded-full',
                  completed && 'bg-emerald-500/15 text-emerald-300',
                  !completed && isActive && 'bg-amber-400/15 text-amber-300',
                  !completed && !isActive && plan.kind !== 'strength' && 'text-sky-400/60',
                  !completed && !isActive && plan.kind === 'strength' && 'text-white/20',
                )}
              >
                {completed ? (
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                ) : isActive ? (
                  <Sparkles className="h-2.5 w-2.5" />
                ) : plan.kind === 'rest' || plan.kind === 'recovery' ? (
                  <Moon className="h-2.5 w-2.5" />
                ) : (
                  <span className="h-1 w-1 rounded-full bg-current" />
                )}
              </span>
              {isActive && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
              )}
            </Link>
          )
        })}
      </div>
    </section>
  )
}
