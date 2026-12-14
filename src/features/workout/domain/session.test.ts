import { describe, expect, it } from 'vitest'
import { PROGRAM } from '../data/program'
import {
  buildSequence,
  getContextAt,
  getNextCursor,
  getPreviousCursor,
  getSequenceIndex,
  restAfterStep,
  totalSetsForDay,
  validateCursor,
} from './session'
import type { ProgramDay } from './types'

const upperA = PROGRAM.days.find((day) => day.slug === 'upper-a')!
const lowerB = PROGRAM.days.find((day) => day.slug === 'lower-b')!

describe('buildSequence', () => {
  it('alternates paired movements round by round', () => {
    const sequence = buildSequence(upperA)
    expect(sequence.length).toBe(totalSetsForDay(upperA))
    const firstPair = upperA.pairs[0]!
    const firstTwo = sequence.slice(0, 2)
    expect(firstTwo).toHaveLength(2)
    expect(firstTwo[0]).toMatchObject({ pairIndex: 0, exerciseIndex: 0, setNumber: 1 })
    expect(firstTwo[1]).toMatchObject({ pairIndex: 0, exerciseIndex: 1, setNumber: 1 })

    const third = sequence[2]!
    expect(third).toMatchObject({ exerciseIndex: 0, setNumber: 2 })
    expect(firstPair.exercises).toHaveLength(2)
  })

  it('matches the sum of every prescribed set', () => {
    const prescribed = upperA.pairs.reduce(
      (sum, pair) => sum + pair.exercises.reduce((pairSum, item) => pairSum + item.sets, 0),
      0,
    )
    expect(totalSetsForDay(upperA)).toBe(prescribed)
  })

  it('never repeats a step', () => {
    const keys = buildSequence(lowerB).map(
      (step) => `${step.pairIndex}:${step.exerciseIndex}:${step.setNumber}`,
    )
    expect(new Set(keys).size).toBe(keys.length)
  })
})

describe('cursor movement', () => {
  it('walks forward through the pair and backward again', () => {
    const start = buildSequence(upperA)[0]!
    const next = getNextCursor(upperA, start)
    expect(next).toMatchObject({ pairIndex: 0, exerciseIndex: 1, setNumber: 1 })
    expect(getPreviousCursor(upperA, next!)).toEqual(start)
    expect(getSequenceIndex(upperA, next!)).toBe(1)
  })

  it('returns null after the final set', () => {
    const sequence = buildSequence(upperA)
    expect(getNextCursor(upperA, sequence[sequence.length - 1]!)).toBeNull()
  })

  it('repairs an out-of-range cursor', () => {
    const bad = { pairIndex: 99, exerciseIndex: 99, setNumber: 9 }
    expect(validateCursor(upperA, bad)).toEqual(buildSequence(upperA)[0])
  })

  it('resolves the exercise context for a step', () => {
    const context = getContextAt(upperA, buildSequence(upperA)[1]!)
    expect(context?.exercise.id).toBe(upperA.pairs[0]!.exercises[1]!.exerciseId)
    expect(context?.pair.id).toBe(upperA.pairs[0]!.id)
  })
})

describe('restAfterStep', () => {
  it('uses the short transition inside a pair', () => {
    const first = buildSequence(upperA)[0]!
    const rest = restAfterStep(upperA, first)
    expect(rest?.kind).toBe('transition')
    expect(rest?.seconds).toBe(upperA.pairs[0]!.transitionSec)
  })

  it('uses the long pair rest after the second side', () => {
    const second = buildSequence(upperA)[1]!
    const rest = restAfterStep(upperA, second)
    expect(rest?.kind).toBe('pair')
    expect(rest?.seconds).toBe(upperA.pairs[0]!.restSec)
    expect(rest!.label).toContain(upperA.pairs[0]!.label)
  })

  it('has no rest plan after the last set', () => {
    const sequence = buildSequence(upperA)
    expect(restAfterStep(upperA, sequence[sequence.length - 1]!)).toBeNull()
  })
})

describe('program invariants', () => {
  it('is a seven-day cycle with four strength days', () => {
    expect(PROGRAM.days).toHaveLength(7)
    expect(PROGRAM.days.map((day) => day.weekday).sort()).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(PROGRAM.days.filter((day) => day.kind === 'strength')).toHaveLength(4)
  })

  it('pairs every strength movement with an antagonist and sane rests', () => {
    PROGRAM.days
      .filter((day): day is ProgramDay => day.kind === 'strength')
      .forEach((day) => {
        expect(day.pairs.length).toBeGreaterThanOrEqual(3)
        day.pairs.forEach((pair) => {
          expect(pair.exercises.length).toBe(2)
          expect(pair.restSec).toBeGreaterThan(pair.transitionSec)
          const [a, b] = pair.exercises
          expect(a!.exerciseId).not.toBe(b!.exerciseId)
        })
      })
  })
})
