import { useSyncExternalStore } from 'react'
import { db } from '@/db/database'
import type { AppSettings } from '@/features/workout/domain/types'
import { DEFAULT_SETTINGS } from '@/features/workout/domain/types'

let cached: AppSettings | null = null
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot(): AppSettings {
  return cached ?? DEFAULT_SETTINGS
}

export function setSettingsCache(settings: AppSettings) {
  cached = settings
  emit()
}

export async function loadSettings(): Promise<AppSettings> {
  const existing = await db.settings.get('app')
  if (!existing) {
    const created = { ...DEFAULT_SETTINGS, createdAt: new Date().toISOString() }
    await db.settings.put(created)
    cached = created
    emit()
    return created
  }
  cached = existing
  emit()
  return existing
}

export async function saveSettings(patch: Partial<Omit<AppSettings, 'id'>>): Promise<AppSettings> {
  const current = cached ?? (await loadSettings())
  const next: AppSettings = { ...current, ...patch }
  await db.settings.put(next)
  cached = next
  emit()
  return next
}

export function useSettings(): AppSettings {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
