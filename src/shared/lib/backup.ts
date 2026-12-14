import { z } from 'zod'
import { db } from '@/db/database'
import { toDateKey } from '@/shared/lib/dates'
import {
  DEFAULT_SETTINGS,
  MUSCLE_IDS,
  type AppSettings,
  type Exercise,
  type SetLog,
  type WorkoutSession,
} from '@/features/workout/domain/types'

export const BACKUP_APP_ID = 'forma'
export const BACKUP_VERSION = 1

const muscleSchema = z.enum(MUSCLE_IDS)

const exerciseSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.enum(['compound', 'isolation', 'mobility', 'conditioning']),
  equipment: z.enum(['barbell', 'dumbbell', 'cable', 'machine', 'bodyweight', 'kettlebell', 'band', 'bench']),
  primaryMuscles: z.array(muscleSchema),
  secondaryMuscles: z.array(muscleSchema),
  cue: z.string(),
  instructions: z.array(z.string()),
  isCustom: z.boolean().optional(),
  createdAt: z.string().optional(),
})

const cursorSchema = z.object({
  pairIndex: z.number().int().min(0),
  exerciseIndex: z.number().int().min(0),
  setNumber: z.number().int().min(1),
})

const sessionSchema = z.object({
  id: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid session date'),
  dayId: z.string().min(1),
  dayTitle: z.string().min(1),
  daySlug: z.string().min(1),
  kind: z.enum(['strength', 'recovery', 'rest', 'mobility']),
  status: z.enum(['active', 'completed', 'abandoned']),
  startedAt: z.string().min(1),
  completedAt: z.string().optional(),
  durationSec: z.number().min(0).optional(),
  cursor: cursorSchema,
  totalSets: z.number().min(0),
  totalReps: z.number().min(0),
  totalVolumeKg: z.number().min(0),
  notes: z.string().max(2000).optional(),
  feeling: z.number().min(1).max(5).optional(),
})

const setLogSchema = z.object({
  id: z.string().min(1),
  sessionId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid set date'),
  exerciseId: z.string().min(1),
  exerciseName: z.string().min(1),
  pairId: z.string(),
  pairLabel: z.string(),
  setNumber: z.number().int().min(1),
  targetReps: z.number().min(0),
  actualReps: z.number().min(0),
  weightKg: z.number().min(0),
  unit: z.enum(['reps', 'seconds']),
  completedAt: z.string().min(1),
  primaryMuscles: z.array(muscleSchema),
  secondaryMuscles: z.array(muscleSchema),
  isRecovery: z.boolean().optional(),
})

const settingsSchema = z.object({
  id: z.literal('app'),
  displayName: z.string().min(1).max(40),
  unit: z.enum(['kg', 'lb']),
  soundEnabled: z.boolean(),
  vibrationEnabled: z.boolean(),
  wakeLockEnabled: z.boolean(),
  autoStartRest: z.boolean(),
  defaultRestSec: z.number().int().min(10).max(600),
  weeklyStart: z.number().int().min(0).max(6),
  createdAt: z.string().min(1),
})

export const backupSchema = z.object({
  app: z.literal(BACKUP_APP_ID),
  version: z.literal(BACKUP_VERSION),
  exportedAt: z.string().min(1),
  data: z.object({
    settings: settingsSchema.nullable(),
    exercises: z.array(exerciseSchema),
    sessions: z.array(sessionSchema),
    setLogs: z.array(setLogSchema),
  }),
})

export type FormaBackup = z.infer<typeof backupSchema>

export interface BackupPayload {
  settings: AppSettings | null
  exercises: Exercise[]
  sessions: WorkoutSession[]
  setLogs: SetLog[]
}

export type BackupParseResult =
  | { ok: true; backup: FormaBackup }
  | { ok: false; error: string; issues: string[] }

export function buildBackup(payload: BackupPayload, exportedAt = new Date().toISOString()): FormaBackup {
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt,
    data: {
      settings: payload.settings,
      exercises: payload.exercises,
      sessions: payload.sessions,
      setLogs: payload.setLogs,
    },
  }
}

export function parseBackup(text: string): BackupParseResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'That file is not valid JSON.', issues: [] }
  }

  const parsed = backupSchema.safeParse(raw)
  if (!parsed.success) {
    const issues = parsed.error.issues.slice(0, 6).map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'backup'
      return `${path}: ${issue.message}`
    })
    return {
      ok: false,
      error: 'This file does not look like a Forma backup.',
      issues,
    }
  }

  const sessionIds = new Set(parsed.data.data.sessions.map((session) => session.id))
  const orphans = parsed.data.data.setLogs.filter((log) => !sessionIds.has(log.sessionId))
  if (orphans.length > 0) {
    return {
      ok: false,
      error: 'This backup is inconsistent: some sets reference missing sessions.',
      issues: [`${orphans.length} orphaned set ${orphans.length === 1 ? 'entry' : 'entries'}`],
    }
  }

  return { ok: true, backup: parsed.data }
}

export function backupSummary(backup: FormaBackup): { sessions: number; setLogs: number; exercises: number; custom: number } {
  return {
    sessions: backup.data.sessions.length,
    setLogs: backup.data.setLogs.length,
    exercises: backup.data.exercises.length,
    custom: backup.data.exercises.filter((exercise) => exercise.isCustom).length,
  }
}

export async function collectBackup(): Promise<FormaBackup> {
  const [settings, exercises, sessions, setLogs] = await Promise.all([
    db.settings.get('app'),
    db.exercises.toArray(),
    db.sessions.toArray(),
    db.setLogs.toArray(),
  ])
  return buildBackup({ settings: settings ?? null, exercises, sessions, setLogs })
}

export function backupFileName(date = new Date()): string {
  return `forma-backup-${toDateKey(date)}.json`
}

export function serializeBackup(backup: FormaBackup): string {
  return JSON.stringify(backup, null, 2)
}

export function downloadBackup(backup: FormaBackup, fileName = backupFileName()): void {
  const blob = new Blob([serializeBackup(backup)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Replaces every local table with the backup contents. Runs in a single
 * transaction, so a failed restore leaves the current log untouched.
 */
export async function restoreBackup(backup: FormaBackup): Promise<void> {
  const { settings, exercises, sessions, setLogs } = backup.data
  await db.transaction('rw', db.settings, db.exercises, db.sessions, db.setLogs, async () => {
    await Promise.all([db.sessions.clear(), db.setLogs.clear(), db.exercises.clear()])
    if (exercises.length > 0) await db.exercises.bulkPut(exercises)
    if (sessions.length > 0) await db.sessions.bulkPut(sessions)
    if (setLogs.length > 0) await db.setLogs.bulkPut(setLogs)
    await db.settings.put(settings ?? { ...DEFAULT_SETTINGS, createdAt: new Date().toISOString() })
  })
}

/** Careful: wipes the local log. Exercises are re-seeded on next launch. */
export async function clearAllData(): Promise<void> {
  await db.transaction('rw', db.settings, db.exercises, db.sessions, db.setLogs, async () => {
    await Promise.all([db.sessions.clear(), db.setLogs.clear(), db.exercises.clear(), db.settings.clear()])
  })
}

export async function storageEstimate(): Promise<{ usage: number; quota: number } | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) return null
  try {
    const estimate = await navigator.storage.estimate()
    return { usage: estimate.usage ?? 0, quota: estimate.quota ?? 0 }
  } catch {
    return null
  }
}
