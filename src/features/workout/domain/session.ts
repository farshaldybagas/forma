import type {
  ActiveExerciseContext,
  Exercise,
  ExercisePair,
  ProgramDay,
  SessionCursor,
  SetLog,
} from './types'
import { getExercise } from '../../exercises/data/exercises'

export interface SequenceStep {
  pairIndex: number
  exerciseIndex: number
  setNumber: number
}

/**
 * Flatten a day into the exact order a paired-set session runs:
 * pair A round 1 (A1, A2), pair A round 2 (A1, A2), … then pair B.
 */
export function buildSequence(day: ProgramDay): SequenceStep[] {
  const steps: SequenceStep[] = []
  day.pairs.forEach((pair, pairIndex) => {
    const maxSets = Math.max(...pair.exercises.map((exercise) => exercise.sets), 0)
    for (let setNumber = 1; setNumber <= maxSets; setNumber += 1) {
      pair.exercises.forEach((programSet, exerciseIndex) => {
        if (setNumber <= programSet.sets) {
          steps.push({ pairIndex, exerciseIndex, setNumber })
        }
      })
    }
  })
  return steps
}

export function startCursor(day: ProgramDay): SessionCursor {
  const first = buildSequence(day)[0]
  if (!first) return { pairIndex: 0, exerciseIndex: 0, setNumber: 1 }
  return first
}

export function getContextAt(day: ProgramDay, cursor: SessionCursor): ActiveExerciseContext | null {
  const pair = day.pairs[cursor.pairIndex]
  const programSet = pair?.exercises[cursor.exerciseIndex]
  if (!pair || !programSet) return null
  const exercise = getExercise(programSet.exerciseId)
  if (!exercise) return null
  return {
    pairIndex: cursor.pairIndex,
    exerciseIndex: cursor.exerciseIndex,
    setNumber: cursor.setNumber,
    pair,
    programSet,
    exercise,
  }
}

export function getSequenceIndex(day: ProgramDay, cursor: SessionCursor): number {
  return buildSequence(day).findIndex(
    (step) =>
      step.pairIndex === cursor.pairIndex &&
      step.exerciseIndex === cursor.exerciseIndex &&
      step.setNumber === cursor.setNumber,
  )
}

export function getNextCursor(day: ProgramDay, cursor: SessionCursor): SessionCursor | null {
  const sequence = buildSequence(day)
  const index = getSequenceIndex(day, cursor)
  const next = sequence[index + 1]
  return next ? { ...next } : null
}

export function getPreviousCursor(day: ProgramDay, cursor: SessionCursor): SessionCursor | null {
  const sequence = buildSequence(day)
  const index = getSequenceIndex(day, cursor)
  const previous = sequence[index - 1]
  return previous ? { ...previous } : null
}

export function contextProgress(day: ProgramDay, cursor: SessionCursor): { current: number; total: number } {
  const sequence = buildSequence(day)
  const index = getSequenceIndex(day, cursor)
  return { current: index < 0 ? 0 : index + 1, total: sequence.length }
}

export type RestKind = 'transition' | 'pair' | 'manual'

export interface RestPlan {
  seconds: number
  label: string
  kind: RestKind
}

export function restAfterStep(day: ProgramDay, current: SessionCursor): RestPlan | null {
  const next = getNextCursor(day, current)
  if (!next) return null
  const currentPair = day.pairs[current.pairIndex]
  if (!currentPair) return null
  const nextPair = day.pairs[next.pairIndex]
  const nextSet = nextPair?.exercises[next.exerciseIndex]
  const nextExercise = nextSet ? getExercise(nextSet.exerciseId) : undefined
  const nextName = nextExercise?.name ?? 'next set'

  if (next.pairIndex === current.pairIndex && next.exerciseIndex > current.exerciseIndex) {
    return {
      seconds: currentPair.transitionSec,
      label: `Switch to ${nextName}`,
      kind: 'transition',
    }
  }

  return {
    seconds: currentPair.restSec,
    label:
      next.pairIndex === current.pairIndex
        ? `Round ${next.setNumber} · ${currentPair.label} pair`
        : `Next · ${nextPair?.label ?? ''} pair`,
    kind: 'pair',
  }
}

export function pairSetsLabel(pair: ExercisePair): string {
  const sets = Math.max(...pair.exercises.map((exercise) => exercise.sets), 0)
  return `${sets} rounds`
}

export function completedSetsByExercise(logs: SetLog[]): Map<string, SetLog[]> {
  const map = new Map<string, SetLog[]>()
  logs.forEach((log) => {
    const existing = map.get(log.exerciseId) ?? []
    existing.push(log)
    map.set(log.exerciseId, existing)
  })
  return map
}

export function lastPerformanceForExercise(exercise: Exercise, logs: SetLog[]): SetLog | undefined {
  return logs.find((log) => log.exerciseId === exercise.id)
}

export function totalSetsForDay(day: ProgramDay): number {
  return buildSequence(day).length
}

export function validateCursor(day: ProgramDay, cursor: SessionCursor): SessionCursor {
  const sequence = buildSequence(day)
  if (sequence.length === 0) return { pairIndex: 0, exerciseIndex: 0, setNumber: 1 }
  const index = getSequenceIndex(day, cursor)
  if (index >= 0) return cursor
  return { ...sequence[0]! }
}
