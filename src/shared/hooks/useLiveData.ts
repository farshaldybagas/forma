import { useLiveQuery } from 'dexie-react-hooks'
import { getActiveSession, getSession, getSessionLogs, getSettings } from '@/db/repositories'
import type { AppSettings } from '@/features/workout/domain/types'
import { DEFAULT_SETTINGS } from '@/features/workout/domain/types'

export function useActiveSession() {
  return useLiveQuery(() => getActiveSession(), [], undefined)
}

export function useSession(sessionId: string | undefined) {
  return useLiveQuery(() => (sessionId ? getSession(sessionId) : Promise.resolve(undefined)), [sessionId], undefined)
}

export function useSessionLogs(sessionId: string | undefined) {
  return useLiveQuery(
    () => (sessionId ? getSessionLogs(sessionId) : Promise.resolve([])),
    [sessionId],
    [],
  )
}

export function useSettingsLive(): AppSettings {
  return useLiveQuery(() => getSettings(), [], DEFAULT_SETTINGS) ?? DEFAULT_SETTINGS
}
