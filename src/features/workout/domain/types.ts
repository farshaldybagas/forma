export const MUSCLE_IDS = [
  'chest',
  'upperBack',
  'lats',
  'traps',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'obliques',
  'lowerBack',
  'glutes',
  'quads',
  'hamstrings',
  'calves',
] as const

export type MuscleId = (typeof MUSCLE_IDS)[number]

export type MuscleRegion = 'upper' | 'core' | 'lower'

export interface MuscleMeta {
  id: MuscleId
  label: string
  shortLabel: string
  region: MuscleRegion
  antagonist?: MuscleId
}

export const MUSCLES: Record<MuscleId, MuscleMeta> = {
  chest: { id: 'chest', label: 'Chest', shortLabel: 'Chest', region: 'upper', antagonist: 'upperBack' },
  upperBack: { id: 'upperBack', label: 'Upper Back', shortLabel: 'Upper back', region: 'upper', antagonist: 'chest' },
  lats: { id: 'lats', label: 'Lats', shortLabel: 'Lats', region: 'upper', antagonist: 'chest' },
  traps: { id: 'traps', label: 'Trapezius', shortLabel: 'Traps', region: 'upper' },
  shoulders: { id: 'shoulders', label: 'Shoulders', shortLabel: 'Shoulders', region: 'upper' },
  biceps: { id: 'biceps', label: 'Biceps', shortLabel: 'Biceps', region: 'upper', antagonist: 'triceps' },
  triceps: { id: 'triceps', label: 'Triceps', shortLabel: 'Triceps', region: 'upper', antagonist: 'biceps' },
  forearms: { id: 'forearms', label: 'Forearms', shortLabel: 'Forearms', region: 'upper' },
  abs: { id: 'abs', label: 'Abdominals', shortLabel: 'Abs', region: 'core', antagonist: 'lowerBack' },
  obliques: { id: 'obliques', label: 'Obliques', shortLabel: 'Obliques', region: 'core' },
  lowerBack: { id: 'lowerBack', label: 'Lower Back', shortLabel: 'Lower back', region: 'core', antagonist: 'abs' },
  glutes: { id: 'glutes', label: 'Glutes', shortLabel: 'Glutes', region: 'lower', antagonist: 'quads' },
  quads: { id: 'quads', label: 'Quadriceps', shortLabel: 'Quads', region: 'lower', antagonist: 'hamstrings' },
  hamstrings: { id: 'hamstrings', label: 'Hamstrings', shortLabel: 'Hamstrings', region: 'lower', antagonist: 'quads' },
  calves: { id: 'calves', label: 'Calves', shortLabel: 'Calves', region: 'lower' },
}

export const ALL_MUSCLES: MuscleId[] = [...MUSCLE_IDS]

export type Equipment =
  | 'barbell'
  | 'dumbbell'
  | 'cable'
  | 'machine'
  | 'bodyweight'
  | 'kettlebell'
  | 'band'
  | 'bench'

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  barbell: 'Barbell',
  dumbbell: 'Dumbbell',
  cable: 'Cable',
  machine: 'Machine',
  bodyweight: 'Bodyweight',
  kettlebell: 'Kettlebell',
  band: 'Band',
  bench: 'Bench',
}

export type ExerciseCategory = 'compound' | 'isolation' | 'mobility' | 'conditioning'
export type LoadUnit = 'reps' | 'seconds'

export interface Exercise {
  id: string
  name: string
  category: ExerciseCategory
  equipment: Equipment
  primaryMuscles: MuscleId[]
  secondaryMuscles: MuscleId[]
  cue: string
  instructions: string[]
  isCustom?: boolean
  createdAt?: string
}

export interface ProgramSet {
  id: string
  exerciseId: string
  sets: number
  targetReps: number
  unit: LoadUnit
  note?: string
}

export interface ExercisePair {
  id: string
  label: string
  /** Long rest after both exercises have completed the round. */
  restSec: number
  /** Short transition between the two paired movements. */
  transitionSec: number
  exercises: ProgramSet[]
}

export type ProgramDayKind = 'strength' | 'recovery' | 'rest' | 'mobility'

export interface RecoveryItem {
  id: string
  title: string
  detail: string
  minutes?: number
  seconds?: number
  icon: 'walk' | 'water' | 'sleep' | 'breath' | 'mobility' | 'sun' | 'moon' | 'stretch'
}

export interface ProgramDay {
  id: string
  slug: string
  weekday: number
  title: string
  subtitle: string
  kind: ProgramDayKind
  focus: string
  estimatedMinutes: number
  pairs: ExercisePair[]
  recovery: RecoveryItem[]
}

export interface Program {
  id: string
  name: string
  tagline: string
  description: string
  days: ProgramDay[]
}

export interface SessionCursor {
  pairIndex: number
  exerciseIndex: number
  setNumber: number
}

export type SessionStatus = 'active' | 'completed' | 'abandoned'

export interface WorkoutSession {
  id: string
  date: string
  dayId: string
  dayTitle: string
  daySlug: string
  kind: ProgramDayKind
  status: SessionStatus
  startedAt: string
  completedAt?: string
  durationSec?: number
  cursor: SessionCursor
  totalSets: number
  totalReps: number
  totalVolumeKg: number
  notes?: string
  feeling?: number
}

export interface SetLog {
  id: string
  sessionId: string
  date: string
  exerciseId: string
  exerciseName: string
  pairId: string
  pairLabel: string
  setNumber: number
  targetReps: number
  actualReps: number
  weightKg: number
  unit: LoadUnit
  completedAt: string
  primaryMuscles: MuscleId[]
  secondaryMuscles: MuscleId[]
  isRecovery?: boolean
}

export interface AppSettings {
  id: 'app'
  displayName: string
  unit: 'kg' | 'lb'
  soundEnabled: boolean
  vibrationEnabled: boolean
  wakeLockEnabled: boolean
  autoStartRest: boolean
  defaultRestSec: number
  weeklyStart: number
  createdAt: string
}

export interface ActiveExerciseContext {
  pairIndex: number
  exerciseIndex: number
  setNumber: number
  pair: ExercisePair
  programSet: ProgramSet
  exercise: Exercise
}

export interface SessionSummary {
  session: WorkoutSession
  logs: SetLog[]
  volumeByMuscle: Partial<Record<MuscleId, number>>
  setsByMuscle: Partial<Record<MuscleId, number>>
}

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'app',
  displayName: 'Athlete',
  unit: 'kg',
  soundEnabled: true,
  vibrationEnabled: true,
  wakeLockEnabled: true,
  autoStartRest: true,
  defaultRestSec: 90,
  weeklyStart: 1,
  createdAt: new Date().toISOString(),
}
