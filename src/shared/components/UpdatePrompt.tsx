import { useRegisterSW } from 'virtual:pwa-register/react'
import { RefreshCw, Sparkles, X } from 'lucide-react'
import { Button } from '@/shared/components/Button'

/**
 * Offers a deliberate refresh when a new service worker is waiting, so an
 * in-progress session is never reloaded out from under the user.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      if (!registration) return
      window.setInterval(() => {
        if (document.visibilityState === 'visible') void registration.update()
      }, 60 * 60 * 1000)
    },
  })

  if (!needRefresh && !offlineReady) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-[calc(76px+var(--safe-bottom))] z-[80] mx-auto max-w-md animate-rise rounded-2xl border border-emerald-500/20 bg-ink/95 p-3.5 shadow-2xl backdrop-blur-xl lg:inset-x-auto lg:bottom-6 lg:right-6 lg:mx-0 lg:w-[380px]"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-300">
          {needRefresh ? <RefreshCw className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold text-chalk">
            {needRefresh ? 'A new Forma build is ready.' : 'Forma works offline now.'}
          </p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
            {needRefresh
              ? 'Refresh when you are between sets. Your log is saved.'
              : 'Every page is cached on this device. You can install it from Settings.'}
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            {needRefresh && (
              <Button size="sm" onClick={() => void updateServiceWorker(true)} icon={<RefreshCw className="h-3 w-3" />}>
                Refresh
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setNeedRefresh(false)
                setOfflineReady(false)
              }}
            >
              Later
            </Button>
          </div>
        </div>
        <button
          type="button"
          aria-label="Dismiss update notice"
          onClick={() => {
            setNeedRefresh(false)
            setOfflineReady(false)
          }}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-faint transition hover:bg-white/5 hover:text-chalk"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
