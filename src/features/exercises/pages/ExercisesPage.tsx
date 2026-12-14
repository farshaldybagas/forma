import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  ArrowRight,
  ChevronRight,
  Dumbbell,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react'
import { PageHeader, EmptyState } from '@/shared/components/PageHeader'
import { Card } from '@/shared/components/Card'
import { Badge, SectionLabel } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { BodyMap } from '@/features/3d-viewer/components/BodyMap'
import { db } from '@/db/database'
import { MUSCLES, EQUIPMENT_LABELS, type Exercise, type ExerciseCategory } from '@/features/workout/domain/types'
import { cn } from '@/shared/lib/utils'

const FILTERS: Array<{ id: 'all' | ExerciseCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'compound', label: 'Compound' },
  { id: 'isolation', label: 'Isolation' },
  { id: 'mobility', label: 'Mobility' },
]

export function ExercisesPage() {
  const navigate = useNavigate()
  const exercises = useLiveQuery(() => db.exercises.toArray(), [], [] as Exercise[])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | ExerciseCategory>('all')
  const [equipment, setEquipment] = useState('all')
  const [previewId, setPreviewId] = useState<string | null>(null)

  const equipmentOptions = useMemo(
    () => Array.from(new Set(exercises.map((exercise) => exercise.equipment))).sort(),
    [exercises],
  )

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return exercises
      .filter((exercise) => {
        if (category !== 'all' && exercise.category !== category) return false
        if (equipment !== 'all' && exercise.equipment !== equipment) return false
        if (!normalized) return true
        const haystack = [
          exercise.name,
          exercise.equipment,
          ...exercise.primaryMuscles.map((muscle) => MUSCLES[muscle]?.label ?? ''),
          ...exercise.secondaryMuscles.map((muscle) => MUSCLES[muscle]?.label ?? ''),
        ]
          .join(' ')
          .toLowerCase()
        return haystack.includes(normalized)
      })
      .sort((a, b) => {
        if (a.isCustom !== b.isCustom) return a.isCustom ? -1 : 1
        return a.name.localeCompare(b.name)
      })
  }, [exercises, query, category, equipment])

  useEffect(() => {
    if (previewId && filtered.some((exercise) => exercise.id === previewId)) return
    setPreviewId(filtered[0]?.id ?? null)
  }, [filtered, previewId])

  const preview = filtered.find((exercise) => exercise.id === previewId) ?? filtered[0]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Library"
        title="The movement catalogue."
        description="Every lift in the program, with cues, anatomy, and a live body map. Search by movement or muscle."
        actions={<Badge tone="neutral">{exercises.length} movements</Badge>}
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search bench, hinge, lats…"
            aria-label="Search exercises"
            className="h-11 w-full rounded-2xl border border-white/[0.07] bg-white/[0.025] pl-10 pr-10 text-[12px] text-chalk placeholder:text-faint/70 focus:border-emerald-500/30 focus:bg-white/[0.035] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center rounded-md text-faint hover:bg-white/5 hover:text-chalk"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex flex-1 rounded-xl border border-white/[0.06] bg-white/[0.02] p-0.5">
            {FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setCategory(filter.id)}
                className={cn(
                  'flex-1 rounded-lg px-2.5 py-1.5 text-[10px] font-semibold transition',
                  category === filter.id
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : 'text-faint hover:text-muted',
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <div className="relative">
            <SlidersHorizontal className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-faint" />
            <select
              value={equipment}
              onChange={(event) => setEquipment(event.target.value)}
              aria-label="Filter by equipment"
              className="h-9 appearance-none rounded-xl border border-white/[0.06] bg-white/[0.02] pl-7 pr-6 text-[10px] font-semibold text-muted focus:border-emerald-500/30 focus:outline-none"
            >
              <option value="all">Any gear</option>
              {equipmentOptions.map((option) => (
                <option key={option} value={option}>
                  {EQUIPMENT_LABELS[option] ?? option}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="min-w-0">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-faint">
              {filtered.length} {filtered.length === 1 ? 'movement' : 'movements'}
            </p>
            <Link to="/program" className="text-[10px] font-semibold text-emerald-300/70 hover:text-emerald-300">
              View program
            </Link>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No movements found"
              description="Try a different muscle, piece of equipment, or clear the filters."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setCategory('all')
                    setEquipment('all')
                  }}
                  className="text-[11px] font-semibold text-emerald-300"
                >
                  Clear all filters
                </button>
              }
            />
          ) : (
            <div className="space-y-2">
              {filtered.map((exercise) => (
                <Link
                  key={exercise.id}
                  to={`/library/${exercise.id}`}
                  onMouseEnter={() => setPreviewId(exercise.id)}
                  onFocus={() => setPreviewId(exercise.id)}
                  className={cn(
                    'group flex items-center gap-3 rounded-2xl border px-4 py-3.5 transition',
                    preview?.id === exercise.id
                      ? 'border-emerald-500/20 bg-emerald-500/[0.035]'
                      : 'border-white/[0.055] bg-white/[0.018] hover:border-white/[0.1] hover:bg-white/[0.03]',
                  )}
                >
                  <span
                    className={cn(
                      'grid h-9 w-9 shrink-0 place-items-center rounded-xl border',
                      exercise.category === 'mobility'
                        ? 'border-sky-400/15 bg-sky-400/[0.05] text-sky-300/80'
                        : 'border-white/[0.07] bg-white/[0.025] text-muted',
                    )}
                  >
                    {exercise.category === 'mobility' ? (
                      <Sparkles className="h-3.5 w-3.5" />
                    ) : (
                      <Dumbbell className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-[12.5px] font-semibold text-chalk">{exercise.name}</p>
                      {exercise.isCustom && <Badge tone="emerald">Custom</Badge>}
                    </div>
                    <p className="mt-0.5 truncate text-[9.5px] capitalize text-faint">
                      {EQUIPMENT_LABELS[exercise.equipment]} · {exercise.category}
                      {exercise.primaryMuscles.length > 0
                        ? ` · ${exercise.primaryMuscles.map((muscle) => MUSCLES[muscle]?.shortLabel).join(', ')}`
                        : ''}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-emerald-300" />
                </Link>
              ))}
            </div>
          )}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-6 space-y-3">
            {preview ? (
              <>
                <BodyMap
                  primaryMuscles={preview.primaryMuscles}
                  secondaryMuscles={preview.secondaryMuscles}
                  title="Anatomy preview"
                  subtitle={preview.name}
                  badge={preview.category}
                  height="h-[470px]"
                />
                <Card className="p-4">
                  <div className="flex items-center justify-between">
                    <SectionLabel>Patron cue</SectionLabel>
                    <span className="text-[9px] capitalize text-faint">{EQUIPMENT_LABELS[preview.equipment]}</span>
                  </div>
                  <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
                    <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400/60" />
                    {preview.cue}
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    className="mt-3"
                    onClick={() => navigate(`/library/${preview.id}`)}
                    trailing={<ArrowRight className="h-3.5 w-3.5" />}
                  >
                    Open movement
                  </Button>
                </Card>
              </>
            ) : (
              <Card className="p-6 text-center">
                <p className="text-[11px] text-faint">Select a movement to preview its anatomy.</p>
              </Card>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
