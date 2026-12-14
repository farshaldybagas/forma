import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  CalendarRange,
  Dumbbell,
  House,
  Settings2,
  TrendingUp,
  WifiOff,
  CloudOff,
} from 'lucide-react'
import { Logo } from '@/shared/components/Logo'
import { RestTimerDock } from '@/features/workout/components/RestTimerDock'
import { useSettings } from '@/shared/hooks/useSettings'
import { cn } from '@/shared/lib/utils'
import { format } from 'date-fns'

const NAV_ITEMS = [
  { to: '/', label: 'Today', icon: House, end: true },
  { to: '/program', label: 'Program', icon: CalendarRange },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
  { to: '/library', label: 'Library', icon: Dumbbell },
  { to: '/settings', label: 'Settings', icon: Settings2 },
]

function AmbientBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute -left-40 -top-52 h-[520px] w-[520px] rounded-full bg-emerald-500/[0.075] blur-[130px]" />
      <div className="absolute -right-52 top-1/3 h-[460px] w-[460px] rounded-full bg-sky-500/[0.05] blur-[140px]" />
      <div className="absolute bottom-[-200px] left-1/3 h-[420px] w-[420px] rounded-full bg-emerald-500/[0.035] blur-[120px]" />
      <div
        className="absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.028) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.028) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, black, transparent 75%)',
        }}
      />
    </div>
  )
}

function DesktopSidebar() {
  const settings = useSettings()
  const initials = settings.displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] flex-col border-r border-white/[0.055] bg-ink/60 px-5 pb-5 pt-7 backdrop-blur-xl lg:flex">
      <div className="px-1.5">
        <Logo />
      </div>

      <nav className="mt-10 flex flex-col gap-1" aria-label="Primary">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'group relative flex h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition-all',
                isActive
                  ? 'bg-emerald-500/[0.09] text-chalk'
                  : 'text-muted hover:bg-white/[0.035] hover:text-chalk',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={cn(
                    'absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-emerald-400 transition-all',
                    isActive ? 'opacity-100' : 'opacity-0',
                  )}
                />
                <item.icon
                  className={cn(
                    'h-[18px] w-[18px] transition-colors',
                    isActive ? 'text-emerald-300' : 'text-faint group-hover:text-muted',
                  )}
                  strokeWidth={1.9}
                />
                {item.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-3">
        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-3.5">
          <div className="flex items-center gap-2 text-emerald-300">
            <CloudOff className="h-3.5 w-3.5" />
            <p className="text-[10px] font-bold uppercase tracking-[0.14em]">Local-first</p>
          </div>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-faint">
            Every set stays on this device. Works fully offline.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-white/[0.055] bg-white/[0.02] p-3">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-500/10 text-[10px] font-bold text-emerald-300">
            {initials || 'A'}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-chalk">{settings.displayName}</p>
            <p className="text-[9px] uppercase tracking-[0.12em] text-faint">5-day APS split</p>
          </div>
        </div>
      </div>
    </aside>
  )
}

function MobileHeader() {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.045] bg-ink/70 px-4 py-3 pt-[calc(0.75rem+var(--safe-top))] backdrop-blur-xl lg:hidden">
      <Logo />
      <div className="flex items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.025] px-2.5 py-1.5">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
        </span>
        <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-muted">On device</span>
      </div>
    </header>
  )
}

function MobileNav() {
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.06] glass-nav lg:hidden"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-2 pb-[calc(0.35rem+var(--safe-bottom))] pt-1.5">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'relative flex min-w-[56px] flex-1 flex-col items-center gap-1 rounded-xl px-1 py-1.5 transition-colors',
                isActive ? 'text-emerald-300' : 'text-faint hover:text-muted',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={cn(
                    'absolute top-0 h-[2px] w-6 rounded-full bg-emerald-400 transition-opacity',
                    isActive ? 'opacity-100' : 'opacity-0',
                  )}
                />
                <item.icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.2 : 1.8} />
                <span className="text-[9px] font-semibold tracking-[0.01em]">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export function AppShell() {
  const location = useLocation()
  const today = format(new Date(), 'EEEE, MMMM d')

  return (
    <div className="grain min-h-dvh bg-void">
      <AmbientBackground />
      <DesktopSidebar />
      <div className="relative lg:pl-[260px]">
        <MobileHeader />
        <main className="mx-auto w-full max-w-[1220px] px-4 pb-32 pt-5 lg:px-10 lg:pb-16 lg:pt-10">
          <div className="mb-4 hidden items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-faint lg:flex">
            <WifiOff className="h-3 w-3" />
            <span>{today}</span>
          </div>
          <div key={location.pathname} className="animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
      <MobileNav />
      <RestTimerDock />
    </div>
  )
}
