import { describe, expect, it } from 'vitest'
import {
  BACKUP_APP_ID,
  BACKUP_VERSION,
  backupSummary,
  buildBackup,
  parseBackup,
  serializeBackup,
  type BackupPayload,
} from './backup'
import { DEFAULT_SETTINGS, type SetLog, type WorkoutSession } from '@/features/workout/domain/types'
import { EXERCISES } from '@/features/exercises/data/exercises'

const session: WorkoutSession = {
  id: 'ses_1',
  date: '2026-10-21',
  dayId: 'day-upper-a',
  dayTitle: 'Upper A',
  daySlug: 'upper-a',
  kind: 'strength',
  status: 'completed',
  startedAt: '2026-10-21T09:00:00.000Z',
  completedAt: '2026-10-21T09:50:00.000Z',
  durationSec: 3000,
  cursor: { pairIndex: 0, exerciseIndex: 0, setNumber: 1 },
  totalSets: 1,
  totalReps: 8,
  totalVolumeKg: 480,
  feeling: 4,
}

const setLog: SetLog = {
  id: 'set_1',
  sessionId: session.id,
  date: session.date,
  exerciseId: 'barbell-bench-press',
  exerciseName: 'Barbell Bench Press',
  pairId: 'upper-a-a',
  pairLabel: 'A',
  setNumber: 1,
  targetReps: 8,
  actualReps: 8,
  weightKg: 60,
  unit: 'reps',
  completedAt: '2026-10-21T09:10:00.000Z',
  primaryMuscles: ['chest'],
  secondaryMuscles: ['triceps'],
}

const payload: BackupPayload = {
  settings: DEFAULT_SETTINGS,
  exercises: EXERCISES.slice(0, 3),
  sessions: [session],
  setLogs: [setLog],
}

describe('backup round-trip', () => {
  it('serializes and validates its own output', () => {
    const backup = buildBackup(payload, '2026-10-21T12:00:00.000Z')
    expect(backup.app).toBe(BACKUP_APP_ID)
    expect(backup.version).toBe(BACKUP_VERSION)

    const result = parseBackup(serializeBackup(backup))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.data.sessions).toHaveLength(1)
    expect(result.backup.data.setLogs[0]?.exerciseName).toBe('Barbell Bench Press')
    expect(result.backup.data.settings?.displayName).toBe(DEFAULT_SETTINGS.displayName)
  })

  it('summarizes counts and custom movements', () => {
    const backup = buildBackup({
      ...payload,
      exercises: [{ ...EXERCISES[0]!, isCustom: true }, EXERCISES[1]!],
    })
    expect(backupSummary(backup)).toEqual({
      sessions: 1,
      setLogs: 1,
      exercises: 2,
      custom: 1,
    })
  })

  it('allows a backup without settings', () => {
    const result = parseBackup(serializeBackup(buildBackup({ ...payload, settings: null })))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.data.settings).toBeNull()
  })
})

describe('backup validation', () => {
  const base = buildBackup(payload)

  it('rejects malformed JSON', () => {
    const result = parseBackup('{ nope')
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error).toMatch(/valid JSON/i)
  })

  it('rejects a foreign file', () => {
    const result = parseBackup(JSON.stringify({ hello: 'world' }))
    expect(result.ok).toBe(false)
  })

  it('rejects a future schema version', () => {
    const result = parseBackup(JSON.stringify({ ...base, version: 99 }))
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.issues.length).toBeGreaterThan(0)
  })

  it('rejects a set that references a missing session', () => {
    const orphaned = {
      ...base,
      data: { ...base.data, setLogs: [{ ...setLog, sessionId: 'missing' }] },
    }
    const result = parseBackup(JSON.stringify(orphaned))
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error).toMatch(/missing sessions/i)
  })

  it('rejects bad dates and out-of-range fields', () => {
    const badDate = {
      ...base,
      data: { ...base.data, setLogs: [{ ...setLog, date: '21/10/2026' }] },
    }
    expect(parseBackup(JSON.stringify(badDate)).ok).toBe(false)

    const badFeeling = {
      ...base,
      data: { ...base.data, sessions: [{ ...session, feeling: 12 }] },
    }
    expect(parseBackup(JSON.stringify(badFeeling)).ok).toBe(false)

    const badRest = {
      ...base,
      data: {
        ...base.data,
        settings: { ...DEFAULT_SETTINGS, defaultRestSec: 2 },
      },
    }
    expect(parseBackup(JSON.stringify(badRest)).ok).toBe(false)
  })

  it('rejects an unknown muscle id', () => {
    const badMuscle = {
      ...base,
      data: { ...base.data, setLogs: [{ ...setLog, primaryMuscles: ['neck'] }] },
    }
    expect(parseBackup(JSON.stringify(badMuscle)).ok).toBe(false)
  })
})
