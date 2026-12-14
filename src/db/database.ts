import Dexie, { type Table } from 'dexie'
import type { AppSettings, Exercise, SetLog, WorkoutSession } from '../features/workout/domain/types'
import { DEFAULT_SETTINGS } from '../features/workout/domain/types'
import { EXERCISES } from '../features/exercises/data/exercises'

export class FormaDatabase extends Dexie {
  exercises!: Table<Exercise, string>
  sessions!: Table<WorkoutSession, string>
  setLogs!: Table<SetLog, string>
  settings!: Table<AppSettings, string>

  constructor() {
    super('forma')
    this.version(1).stores({
      exercises: 'id, name, category, equipment, *primaryMuscles, *secondaryMuscles, isCustom',
      sessions: 'id, date, status, dayId, daySlug, startedAt, [date+status]',
      setLogs: 'id, sessionId, date, exerciseId, completedAt, [sessionId+exerciseId]',
      settings: 'id',
    })
  }
}

export const db = new FormaDatabase()

let initPromise: Promise<void> | null = null

export function initializeDatabase(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await db.open()
      const existing = await db.settings.get('app')
      if (!existing) {
        await db.settings.put({ ...DEFAULT_SETTINGS, createdAt: new Date().toISOString() })
      }

      const existingIds = new Set((await db.exercises.toCollection().primaryKeys()) as string[])
      const missing = EXERCISES.filter((exercise) => !existingIds.has(exercise.id)).map((exercise) => ({
        ...exercise,
        createdAt: new Date().toISOString(),
      }))
      if (missing.length > 0) {
        await db.exercises.bulkAdd(missing)
      }
    })().catch((error) => {
      initPromise = null
      throw error
    })
  }
  return initPromise
}
