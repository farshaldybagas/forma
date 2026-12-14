import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { RestKind } from '../domain/session'

export interface RestTimerState {
  endAt: number | null
  totalMs: number
  initialSeconds: number
  label: string
  kind: RestKind
  startedAt: number | null
  start: (seconds: number, label: string, kind?: RestKind) => void
  extend: (seconds?: number) => void
  stop: () => void
}

export const useRestTimerStore = create<RestTimerState>()(
  persist(
    (set, get) => ({
      endAt: null,
      totalMs: 0,
      initialSeconds: 0,
      label: '',
      kind: 'manual',
      startedAt: null,
      start: (seconds, label, kind = 'manual') => {
        const now = Date.now()
        const duration = Math.max(1, Math.round(seconds))
        set({
          endAt: now + duration * 1000,
          totalMs: duration * 1000,
          initialSeconds: duration,
          label,
          kind,
          startedAt: now,
        })
      },
      extend: (seconds = 30) => {
        const state = get()
        const delta = Math.max(1, seconds) * 1000
        if (state.endAt === null) {
          state.start(seconds, 'Added rest', 'manual')
          return
        }
        set({
          endAt: state.endAt + delta,
          totalMs: state.totalMs + delta,
        })
      },
      stop: () =>
        set({
          endAt: null,
          totalMs: 0,
          initialSeconds: 0,
          label: '',
          kind: 'manual',
          startedAt: null,
        }),
    }),
    {
      name: 'forma-rest-timer',
      partialize: (state) => ({
        endAt: state.endAt,
        totalMs: state.totalMs,
        initialSeconds: state.initialSeconds,
        label: state.label,
        kind: state.kind,
        startedAt: state.startedAt,
      }),
    },
  ),
)

export function getRemainingMs(endAt: number | null, now = Date.now()): number {
  if (!endAt) return 0
  return Math.max(0, endAt - now)
}

export function getRemainingSeconds(endAt: number | null, now = Date.now()): number {
  return Math.ceil(getRemainingMs(endAt, now) / 1000)
}

export function getTimerProgress(endAt: number | null, totalMs: number, now = Date.now()): number {
  if (!endAt || totalMs <= 0) return 0
  return Math.min(1, Math.max(0, 1 - getRemainingMs(endAt, now) / totalMs))
}
