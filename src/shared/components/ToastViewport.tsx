import { AlertTriangle, Check, Info, X } from 'lucide-react'
import { useToastStore } from '@/shared/store/toastStore'
import { cn } from '@/shared/lib/utils'

export function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts)
  const dismiss = useToastStore((state) => state.dismiss)

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(0.75rem+var(--safe-top))] z-[120] flex flex-col items-center gap-2 px-4 lg:top-5 lg:items-end lg:pr-6">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={cn(
            'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-ink/95 px-4 py-3 shadow-2xl backdrop-blur-xl animate-rise',
            toast.tone === 'default' && 'border-white/10',
            toast.tone === 'success' && 'border-emerald-500/25',
            toast.tone === 'warning' && 'border-amber-400/25',
            toast.tone === 'danger' && 'border-red-400/25',
          )}
        >
          <span
            className={cn(
              'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg',
              toast.tone === 'default' && 'bg-white/[0.06] text-muted',
              toast.tone === 'success' && 'bg-emerald-500/10 text-emerald-300',
              toast.tone === 'warning' && 'bg-amber-400/10 text-amber-300',
              toast.tone === 'danger' && 'bg-red-400/10 text-red-300',
            )}
          >
            {toast.tone === 'success' ? (
              <Check className="h-3.5 w-3.5" />
            ) : toast.tone === 'warning' || toast.tone === 'danger' ? (
              <AlertTriangle className="h-3.5 w-3.5" />
            ) : (
              <Info className="h-3.5 w-3.5" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold text-chalk">{toast.message}</p>
            {toast.description && <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{toast.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            aria-label="Dismiss notification"
            className="mt-0.5 text-faint transition hover:text-chalk"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}
