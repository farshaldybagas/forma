import { describe, expect, it } from 'vitest'
import { PROGRAM, PROGRAM_MAP, getDayByWeekday, getTodayDay, totalWorkingSets } from './program'
import { EXERCISES, getExercise } from '@/features/exercises/data/exercises'

describe('program data', () => {
  it('follows the five-day antagonist split', () => {
    expect(PROGRAM.days.map((day) => day.title)).toEqual([
      'Upper A',
      'Lower A',
      'Active Rest',
      'Upper B',
      'Lower B',
      'Full Rest',
      'Mobility',
    ])
    expect(PROGRAM_MAP.size).toBe(7)
  })

  it('looks up days by weekday and id', () => {
    expect(getDayByWeekday(0).slug).toBe('upper-a')
    expect(getDayByWeekday(3).slug).toBe('upper-b')
    expect(getTodayDay(new Date('2026-10-21T12:00:00')).title).toBe('Active Rest')
    expect(PROGRAM_MAP.get('day-lower-b')?.title).toBe('Lower B')
  })

  it('only references exercises that exist in the library', () => {
    const missing = PROGRAM.days.flatMap((day) =>
      day.pairs.flatMap((pair) =>
        pair.exercises
          .filter((programSet) => !getExercise(programSet.exerciseId))
          .map((programSet) => `${day.slug}/${programSet.exerciseId}`),
      ),
    )
    expect(missing).toEqual([])
  })

  it('gives strength days a real workload and a rest plan', () => {
    PROGRAM.days
      .filter((day) => day.kind === 'strength')
      .forEach((day) => {
        expect(totalWorkingSets(day)).toBeGreaterThanOrEqual(18)
        expect(day.estimatedMinutes).toBeGreaterThan(30)
        day.pairs.forEach((pair) => {
          expect(pair.transitionSec).toBeGreaterThanOrEqual(15)
          expect(pair.restSec).toBeGreaterThan(pair.transitionSec)
        })
      })
  })

  it('gives recovery days something to check in', () => {
    PROGRAM.days
      .filter((day) => day.kind !== 'strength')
      .forEach((day) => {
        expect(day.recovery.length).toBeGreaterThanOrEqual(3)
        const ids = day.recovery.map((item) => item.id)
        expect(new Set(ids).size).toBe(ids.length)
      })
  })
})

describe('exercise library', () => {
  const ids = EXERCISES.map((exercise) => exercise.id)

  it('has unique ids and names', () => {
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(EXERCISES.map((exercise) => exercise.name)).size).toBe(EXERCISES.length)
  })

  it('has searchable anatomy and coaching content for every movement', () => {
    EXERCISES.forEach((exercise) => {
      expect(exercise.name.trim().length).toBeGreaterThan(2)
      expect(exercise.cue.trim().length).toBeGreaterThan(10)
      expect(exercise.instructions.length).toBeGreaterThanOrEqual(2)
      expect(exercise.primaryMuscles.length + exercise.secondaryMuscles.length).toBeGreaterThan(0)
    })
  })

  it('resolves by id', () => {
    expect(getExercise('barbell-bench-press')?.name).toBe('Barbell Bench Press')
    expect(getExercise('not-a-movement')).toBeUndefined()
  })
})
