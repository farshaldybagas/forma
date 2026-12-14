import { useEffect, useRef } from 'react'
import { useRestTimerStore } from '../store/restTimerStore'
import { useSettings } from '@/shared/hooks/useSettings'
import { playRestComplete, vibrate } from '@/shared/lib/audio'
import { toast } from '@/shared/store/toastStore'
import { useWakeLock } from '@/shared/hooks/useWakeLock'

/**
 * Single global owner of rest-timer expiry. Countdown is always derived from
 * `endAt` wall-clock time, so background tab throttling cannot drift it.
 */
export function RestTimerEngine() {
  const endAt = useRestTimerStore((state) => state.endAt)
  const startedAt = useRestTimerStore((state) => state.startedAt)
  const stop = useRestTimerStore((state) => state.stop)
  const settings = useSettings()
  const mountedAt = useRef(Date.now())

  useWakeLock(settings.wakeLockEnabled, Boolean(endAt))

  useEffect(() => {
    if (!endAt) return
    let completed = false

    const tick = () => {
      if (completed || Date.now() < endAt) return
      completed = true
      const wasFresh = (startedAt ?? 0) >= mountedAt.current - 1500
      stop()
      if (!wasFresh) return
      if (settings.soundEnabled) playRestComplete()
      if (settings.vibrationEnabled) vibrate([90, 60, 140])
      toast('Rest complete', { description: 'Next set is ready.', tone: 'success', duration: 2600 })
    }

    tick()
    const interval = window.setInterval(tick, 250)
    const onVisibility = () => tick()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [endAt, startedAt, stop, settings.soundEnabled, settings.vibrationEnabled])

  return null
}
