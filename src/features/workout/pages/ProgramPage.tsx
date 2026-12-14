import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { Card } from '@/shared/components/Card'
import { Badge } from '@/shared/components/Badge'
import { PROGRAM, totalWorkingSets } from '@/features/workout/data/program'

export function ProgramPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Antagonist Paired Sets"
        title="Five days. Seven rhythms."
        description="Alternate opposing muscle groups within each round. One works while the other recovers."
      />
      <div className="grid gap-3">
        {PROGRAM.days.map((day) => (
          <Link key={day.id} to={`/day/${day.slug}`}>
            <Card className="group flex items-center gap-4 transition hover:border-emerald-500/20 hover:bg-raised/70">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/[0.06] bg-white/[0.03] font-display text-sm font-semibold text-emerald-300">
                {day.weekday + 1}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-chalk">{day.title}</h3>
                  <Badge tone={day.kind === 'strength' ? 'emerald' : 'sky'}>{day.kind}</Badge>
                </div>
                <p className="mt-0.5 text-[11px] text-muted">{day.focus}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-[0.12em] text-faint">
                  {day.kind === 'strength' ? `${totalWorkingSets(day)} sets` : `${day.recovery.length} habits`}
                </p>
                <p className="text-[10px] text-faint">{day.estimatedMinutes || 0} min</p>
              </div>
              <ChevronRight className="h-4 w-4 text-faint transition group-hover:translate-x-0.5 group-hover:text-emerald-300" />
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
