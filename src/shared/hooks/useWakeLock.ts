import { useEffect, useRef } from 'react'

interface WakeLockSentinelLike extends EventTarget {
  released: boolean
  release: () => Promise<void>
}

type NavigatorWithWakeLock = Navigator & {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>
  }
}

/**
 * Keeps the screen awake during an active session. Re-acquires the lock when
 * the tab becomes visible again, because the platform releases it on hide.
 */
export function useWakeLock(enabled: boolean, active = true) {
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null)

  useEffect(() => {
    const nav = typeof navigator === 'undefined' ? null : (navigator as NavigatorWithWakeLock)
    if (!enabled || !active || !nav?.wakeLock) return

    let cancelled = false

    const request = async () => {
      if (cancelled || document.visibilityState !== 'visible') return
      if (sentinelRef.current && !sentinelRef.current.released) return
      try {
        const sentinel = await nav.wakeLock!.request('screen')
        if (cancelled) {
          void sentinel.release()
          return
        }
        sentinelRef.current = sentinel
        sentinel.addEventListener('release', () => {
          sentinelRef.current = null
        })
      } catch {
        // Denied by power settings or unsupported; session still works.
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') void request()
    }

    void request()
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      if (sentinelRef.current && !sentinelRef.current.released) {
        void sentinelRef.current.release().catch(() => undefined)
      }
      sentinelRef.current = null
    }
  }, [enabled, active])
}

export function useWakeLockSupported(): boolean {
  if (typeof navigator === 'undefined') return false
  return Boolean((navigator as NavigatorWithWakeLock).wakeLock)
}
