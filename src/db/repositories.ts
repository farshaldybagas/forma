import { db } from '@/db/database'
import { createId } from '@/shared/lib/utils'
import { toDateKey } from '@/shared/lib/dates'
import {
  DEFAULT_SETTINGS,
  type ActiveExerciseContext,
  type AppSettings,
  type Exercise,
  type ExerciseCategory,
  type MuscleId,
  type ProgramDay,
  type RecoveryItem,
  type SessionCursor,
  type SetLog,
  type WorkoutSession,
} from '@/features/workout/domain/types'
import { getExercise } from '@/features/exercises/data/exercises'
import { getNextCursor, startCursor, totalSetsForDay } from '@/features/workout/domain/session'

export interface LogSetInput {
  session: WorkoutSession
  context: ActiveExerciseContext
  actualReps: number
  weightKg: number
}

export async function getActiveSession(): Promise<WorkoutSession | undefined> {
  const active = await db.sessions.where('status').equals('active').toArray()
  return active.sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0]
}

export async function getSession(id: string): Promise<WorkoutSession | undefined> {
  return db.sessions.get(id)
}

export async function getSessionLogs(sessionId: string): Promise<SetLog[]> {
  return db.setLogs.where('sessionId').equals(sessionId).sortBy('completedAt')
}

export async function startWorkout(day: ProgramDay, date = toDateKey()): Promise<WorkoutSession> {
  const previous = await getActiveSession()
  const now = new Date().toISOString()
  if (previous) {
    await db.sessions.update(previous.id, {
      status: 'abandoned',
      completedAt: now,
    })
  }

  const session: WorkoutSession = {
    id: createId('ses'),
    date,
    dayId: day.id,
    dayTitle: day.title,
    daySlug: day.slug,
    kind: day.kind,
    status: 'active',
    startedAt: now,
    cursor: startCursor(day),
    totalSets: 0,
    totalReps: 0,
    totalVolumeKg: 0,
  }
  await db.sessions.add(session)
  return session
}

export async function updateCursor(sessionId: string, cursor: SessionCursor): Promise<void> {
  await db.sessions.update(sessionId, { cursor })
}

export async function logSet({ session, context, actualReps, weightKg }: LogSetInput): Promise<SetLog> {
  const now = new Date().toISOString()
  const log: SetLog = {
    id: createId('set'),
    sessionId: session.id,
    date: session.date,
    exerciseId: context.exercise.id,
    exerciseName: context.exercise.name,
    pairId: context.pair.id,
    pairLabel: context.pair.label,
    setNumber: context.setNumber,
    targetReps: context.programSet.targetReps,
    actualReps: Math.max(0, Math.round(actualReps)),
    weightKg: Math.max(0, weightKg),
    unit: context.programSet.unit,
    completedAt: now,
    primaryMuscles: context.exercise.primaryMuscles,
    secondaryMuscles: context.exercise.secondaryMuscles,
  }

  await db.transaction('rw', db.sessions, db.setLogs, async () => {
    await db.setLogs.add(log)
    const all = await db.setLogs.where('sessionId').equals(session.id).toArray()
    const totals = all.reduce(
      (acc, item) => {
        acc.sets += 1
        acc.reps += item.actualReps
        acc.volume += item.actualReps * item.weightKg
        return acc
      },
      { sets: 0, reps: 0, volume: 0 },
    )
    await db.sessions.update(session.id, {
      totalSets: totals.sets,
      totalReps: totals.reps,
      totalVolumeKg: Math.round(totals.volume * 10) / 10,
    })
  })

  return log
}

export async function advanceSessionCursor(
  sessionId: string,
  day: ProgramDay,
  current: SessionCursor,
): Promise<SessionCursor | null> {
  const next = getNextCursor(day, current)
  if (next) {
    await updateCursor(sessionId, next)
  }
  return next
}

export async function updateSessionNotes(
  sessionId: string,
  notes: string,
  feeling?: number,
): Promise<void> {
  await db.sessions.update(sessionId, { notes, ...(feeling ? { feeling } : {}) })
}

export async function finishWorkout(
  sessionId: string,
  options: { notes?: string; feeling?: number; durationSec: number },
): Promise<WorkoutSession | undefined> {
  const session = await db.sessions.get(sessionId)
  if (!session) return undefined
  const logs = await db.setLogs.where('sessionId').equals(sessionId).toArray()
  const totals = logs.reduce(
    (acc, log) => {
      acc.sets += 1
      acc.reps += log.actualReps
      acc.volume += log.actualReps * log.weightKg
      return acc
    },
    { sets: 0, reps: 0, volume: 0 },
  )
  const completedAt = new Date().toISOString()
  const patch: Partial<WorkoutSession> = {
    status: 'completed',
    completedAt,
    durationSec: Math.max(1, Math.round(options.durationSec)),
    totalSets: totals.sets,
    totalReps: totals.reps,
    totalVolumeKg: Math.round(totals.volume * 10) / 10,
    notes: options.notes,
    feeling: options.feeling,
  }
  await db.sessions.update(sessionId, patch)
  return { ...session, ...patch }
}

export async function discardWorkout(sessionId: string): Promise<void> {
  await db.transaction('rw', db.sessions, db.setLogs, async () => {
    await db.setLogs.where('sessionId').equals(sessionId).delete()
    await db.sessions.update(sessionId, {
      status: 'abandoned',
      completedAt: new Date().toISOString(),
      totalSets: 0,
      totalReps: 0,
      totalVolumeKg: 0,
    })
  })
}

export async function deleteSession(sessionId: string): Promise<void> {
  await db.transaction('rw', db.sessions, db.setLogs, async () => {
    await db.setLogs.where('sessionId').equals(sessionId).delete()
    await db.sessions.delete(sessionId)
  })
}

export async function getRecentSessions(limit = 20): Promise<WorkoutSession[]> {
  return db.sessions.orderBy('startedAt').reverse().limit(limit).toArray()
}

export async function getCompletedSessions(sinceDateKey?: string): Promise<WorkoutSession[]> {
  const collection = sinceDateKey
    ? db.sessions.where('date').aboveOrEqual(sinceDateKey)
    : db.sessions.toCollection()
  const sessions = await collection.toArray()
  return sessions
    .filter((session) => session.status === 'completed')
    .sort((a, b) => b.date.localeCompare(a.date))
}

export async function getAllSessions(): Promise<WorkoutSession[]> {
  return db.sessions.toArray()
}

export async function getAllLogs(sinceDateKey?: string): Promise<SetLog[]> {
  if (sinceDateKey) {
    return db.setLogs.where('date').aboveOrEqual(sinceDateKey).toArray()
  }
  return db.setLogs.toArray()
}

export async function getLogsForDate(date: string): Promise<SetLog[]> {
  return db.setLogs.where('date').equals(date).toArray()
}

export async function getExerciseHistory(exerciseId: string): Promise<SetLog[]> {
  const logs = await db.setLogs.where('exerciseId').equals(exerciseId).toArray()
  return logs.sort((a, b) => b.completedAt.localeCompare(a.completedAt))
}

export async function getLastExerciseLog(exerciseId: string): Promise<SetLog | undefined> {
  const history = await getExerciseHistory(exerciseId)
  return history[0]
}

export interface RecoveryCompletion {
  session: WorkoutSession
  logs: SetLog[]
}

export async function recordRecovery(
  day: ProgramDay,
  completedItems: RecoveryItem[],
  date = toDateKey(),
): Promise<RecoveryCompletion> {
  const now = new Date().toISOString()
  const sessionId = createId('ses')
  const session: WorkoutSession = {
    id: sessionId,
    date,
    dayId: day.id,
    dayTitle: day.title,
    daySlug: day.slug,
    kind: day.kind,
    status: 'completed',
    startedAt: now,
    completedAt: now,
    durationSec: day.estimatedMinutes * 60,
    cursor: { pairIndex: 0, exerciseIndex: 0, setNumber: 1 },
    totalSets: completedItems.length,
    totalReps: completedItems.length,
    totalVolumeKg: 0,
  }
  const logs: SetLog[] = completedItems.map((item, index) => ({
    id: createId('set'),
    sessionId,
    date,
    exerciseId: `recovery-${item.id}`,
    exerciseName: item.title,
    pairId: `recovery-${day.slug}`,
    pairLabel: day.kind === 'mobility' ? 'M' : 'R',
    setNumber: index + 1,
    targetReps: 1,
    actualReps: 1,
    weightKg: 0,
    unit: item.seconds ? 'seconds' : 'reps',
    completedAt: now,
    primaryMuscles: [],
    secondaryMuscles: [],
    isRecovery: true,
  }))
  await db.transaction('rw', db.sessions, db.setLogs, async () => {
    await db.sessions.add(session)
    if (logs.length > 0) await db.setLogs.bulkAdd(logs)
  })
  return { session, logs }
}

export async function getSettings(): Promise<AppSettings> {
  const settings = await db.settings.get('app')
  if (!settings) {
    const created = { ...DEFAULT_SETTINGS, createdAt: new Date().toISOString() }
    await db.settings.put(created)
    return created
  }
  return settings
}

export async function updateSettings(patch: Partial<Omit<AppSettings, 'id'>>): Promise<AppSettings> {
  const current = await getSettings()
  const next = { ...current, ...patch }
  await db.settings.put(next)
  return next
}

export interface CustomExerciseInput {
  name: string
  category: ExerciseCategory
  equipment: Exercise['equipment']
  primaryMuscles: MuscleId[]
  secondaryMuscles: MuscleId[]
  cue: string
  instructions: string[]
}

export async function createCustomExercise(input: CustomExerciseInput): Promise<Exercise> {
  const exercise: Exercise = {
    ...input,
    id: createId('ex'),
    isCustom: true,
    createdAt: new Date().toISOString(),
  }
  await db.exercises.add(exercise)
  return exercise
}

export async function updateCustomExercise(id: string, input: CustomExerciseInput): Promise<void> {
  const existing = await db.exercises.get(id)
  if (!existing?.isCustom) throw new Error('Only custom exercises can be edited')
  await db.exercises.put({ ...existing, ...input, id, isCustom: true })
}

export async function deleteCustomExercise(id: string): Promise<void> {
  const existing = await db.exercises.get(id)
  if (!existing?.isCustom) throw new Error('Only custom exercises can be deleted')
  await db.exercises.delete(id)
}

export function exerciseNameForId(exerciseId: string): string {
  return getExercise(exerciseId)?.name ?? exerciseId
}

export function completedSessionCount(sessions: WorkoutSession[]): number {
  return sessions.filter((session) => session.status === 'completed' && session.kind !== 'rest').length
}

export function sessionCompletionRatio(session: WorkoutSession, day: ProgramDay): number {
  const total = Math.max(1, session.kind === 'strength' ? totalSetsForDay(day) : day.recovery.length)
  return Math.min(1, session.totalSets / total)
}
