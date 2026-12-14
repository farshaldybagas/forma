import { describe, expect, it } from 'vitest'
import {
  buildHeatmap,
  computeStreaks,
  consistencyPercent,
  heatLevel,
  muscleExposure,
} from './heatmap'

const LOG = (date: string) => ({ date })

describe('heatLevel', () => {
  it('shades by daily set count', () => {
    expect(heatLevel(0)).toBe(0)
    expect(heatLevel(1)).toBe(1)
    expect(heatLevel(9)).toBe(1)
    expect(heatLevel(10)).toBe(2)
    expect(heatLevel(19)).toBe(2)
    expect(heatLevel(20)).toBe(3)
    expect(heatLevel(29)).toBe(3)
    expect(heatLevel(30)).toBe(4)
    expect(heatLevel(90)).toBe(4)
  })
})

describe('buildHeatmap', () => {
  const endDate = new Date('2026-10-21T12:00:00')
  const data = buildHeatmap(
    [LOG('2026-10-21'), LOG('2026-10-21'), LOG('2026-10-20'), LOG('2025-01-01')],
    { endDate },
  )

  it('builds a full 52-week grid starting on a Monday', () => {
    expect(data.weeks).toHaveLength(52)
    data.weeks.forEach((week) => expect(week.days).toHaveLength(7))
    expect(new Date(`${data.weeks[0]!.days[0]!.key}T00:00:00`).getDay()).toBe(1)
  })

  it('counts only sets that fall inside the matrix', () => {
    expect(data.activeDays).toBe(2)
    expect(data.totalSets).toBe(3)
  })

  it('marks future days and blanks their level', () => {
    const days = data.weeks.flatMap((week) => week.days)
    const future = days.find((day) => day.key === '2026-10-23')
    expect(future?.isFuture).toBe(true)
    expect(future?.level).toBe(0)
  })

  it('keeps month captions from colliding', () => {
    const labelled = data.weeks
      .map((week, index) => ({ index, label: week.monthLabel }))
      .filter((week) => Boolean(week.label))
    expect(labelled.length).toBeGreaterThan(8)
    labelled.forEach((week, index) => {
      if (index === 0) return
      expect(week.index - labelled[index - 1]!.index).toBeGreaterThanOrEqual(4)
    })
    const labels = labelled.map((week) => week.label)
    expect(new Set(labelled.map((week) => week.index)).size).toBe(labels.length)
  })

  it('accepts sessions for the inspected-day count', () => {
    const withSessions = buildHeatmap([LOG('2026-10-21')], {
      endDate,
      sessions: [
        { date: '2026-10-21', status: 'completed' },
        { date: '2026-10-21', status: 'completed' },
        { date: '2026-10-20', status: 'abandoned' },
      ],
    })
    const day = withSessions.weeks.flatMap((week) => week.days).find((entry) => entry.key === '2026-10-21')
    expect(day?.sessions).toBe(2)
  })
})

describe('computeStreaks', () => {
  const end = new Date('2026-10-21T12:00:00')

  it('counts consecutive active days ending today', () => {
    const result = computeStreaks([LOG('2026-10-21'), LOG('2026-10-20'), LOG('2026-10-19')], end)
    expect(result.current).toBe(3)
    expect(result.best).toBe(3)
    expect(result.activeDays).toBe(3)
  })

  it('keeps yesterday as the streak start when today is empty', () => {
    const result = computeStreaks([LOG('2026-10-20'), LOG('2026-10-19')], end)
    expect(result.current).toBe(2)
  })

  it('resets the current streak after a gap but remembers the best run', () => {
    const result = computeStreaks(
      [
        LOG('2026-10-21'),
        LOG('2026-10-10'),
        LOG('2026-10-09'),
        LOG('2026-10-08'),
        LOG('2026-10-07'),
      ],
      end,
    )
    expect(result.current).toBe(1)
    expect(result.best).toBe(4)
  })

  it('returns zeros for an empty log', () => {
    expect(computeStreaks([], end)).toEqual({ current: 0, best: 0, activeDays: 0 })
  })
})

describe('consistencyPercent', () => {
  const end = new Date('2026-10-21T12:00:00')

  it('is the share of the window with any activity', () => {
    const logs = [
      LOG('2026-10-21'),
      LOG('2026-10-14'),
      LOG('2026-10-07'),
      LOG('2026-09-24'),
    ]
    expect(consistencyPercent(logs, 28, end)).toBe(14)
  })

  it('ignores activity older than the window', () => {
    expect(consistencyPercent([LOG('2026-01-01')], 28, end)).toBe(0)
  })
})

describe('muscleExposure', () => {
  it('weights prime movers double and sorts descending', () => {
    const exposure = muscleExposure([
      { primaryMuscles: ['chest'], secondaryMuscles: ['triceps', 'shoulders'] },
      { primaryMuscles: ['chest'], secondaryMuscles: ['triceps'] },
      { primaryMuscles: ['quads'], secondaryMuscles: [] },
    ])
    expect(exposure[0]).toEqual({ muscle: 'chest', count: 4 })
    expect(exposure[1]).toEqual({ muscle: 'triceps', count: 2 })
    expect(exposure.find((entry) => entry.muscle === 'quads')?.count).toBe(2)
  })
})
