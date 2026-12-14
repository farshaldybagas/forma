import { cn } from '@/shared/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden
      className={cn('h-9 w-9', className)}
    >
      <rect width="48" height="48" rx="14" fill="url(#forma-mark-bg)" />
      <rect width="48" height="48" rx="14" stroke="url(#forma-mark-border)" strokeWidth="1" />
      <path d="M15 35V15.8C15 14.8 15.8 14 16.8 14H33" stroke="#052E22" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M15 24H28.5" stroke="#052E22" strokeWidth="6.5" strokeLinecap="round" />
      <circle cx="35" cy="33.5" r="3" fill="#052E22" fillOpacity="0.72" />
      <defs>
        <linearGradient id="forma-mark-bg" x1="4" y1="0" x2="44" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6EE7B7" />
          <stop offset="0.55" stopColor="#10B981" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="forma-mark-border" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="white" stopOpacity="0.5" />
          <stop offset="1" stopColor="white" stopOpacity="0.05" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-[19px] font-semibold tracking-[0.14em] text-chalk">FORMA</span>
          <span className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.22em] text-emerald-400/70">
            Strength in form
          </span>
        </span>
      )}
    </span>
  )
}
