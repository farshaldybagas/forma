import { useEffect, useRef, useState } from 'react'
import {
  Check,
  CloudOff,
  Database,
  Download,
  HardDrive,
  Info,
  MoonStar,
  Smartphone,
  Timer,
  Trash2,
  Upload,
  UserRound,
  Vibrate,
  Volume2,
} from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { Card } from '@/shared/components/Card'
import { Badge, SectionLabel } from '@/shared/components/Badge'
import { Button } from '@/shared/components/Button'
import { Modal } from '@/shared/components/Modal'
import { Toggle } from '@/shared/components/Toggle'
import { useSettings, saveSettings, loadSettings } from '@/shared/hooks/useSettings'
import { useInstallPrompt } from '@/shared/hooks/useInstallPrompt'
import { toast } from '@/shared/store/toastStore'
import { playRestComplete, vibrate } from '@/shared/lib/audio'
import { cn, formatNumber, isStandalone, pluralize } from '@/shared/lib/utils'
import {
  backupFileName,
  backupSummary,
  clearAllData,
  collectBackup,
  downloadBackup,
  parseBackup,
  restoreBackup,
  storageEstimate,
  type FormaBackup,
} from '@/shared/lib/backup'

const REST_OPTIONS = [45, 60, 90, 120, 180]
const LAST_BACKUP_KEY = 'forma-last-backup'

function formatBytes(bytes: number): string {
  if (!bytes) return '0 KB'
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024, 0)} KB`
  return `${formatNumber(bytes / (1024 * 1024), 1)} MB`
}

export function SettingsPage() {
  const settings = useSettings()
  const { canInstall, installed, iosHint, promptInstall } = useInstallPrompt()
  const [name, setName] = useState(settings.displayName)
  const [exporting, setExporting] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [pendingImport, setPendingImport] = useState<{ fileName: string; backup: FormaBackup } | null>(null)
  const [importError, setImportError] = useState<{ message: string; issues: string[] } | null>(null)
  const [storage, setStorage] = useState<{ usage: number; quota: number } | null>(null)
  const [lastBackup, setLastBackup] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void storageEstimate().then(setStorage)
    try {
      setLastBackup(localStorage.getItem(LAST_BACKUP_KEY))
    } catch {
      setLastBackup(null)
    }
  }, [])

  useEffect(() => {
    setName(settings.displayName)
  }, [settings.displayName])

  const commitName = () => {
    const trimmed = name.trim().slice(0, 40)
    if (!trimmed) {
      setName(settings.displayName)
      return
    }
    if (trimmed !== settings.displayName) void saveSettings({ displayName: trimmed })
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      const backup = await collectBackup()
      downloadBackup(backup)
      const stamp = new Date().toISOString()
      try {
        localStorage.setItem(LAST_BACKUP_KEY, stamp)
      } catch {
        // A missing timestamp is cosmetic; the file is already saved.
      }
      setLastBackup(stamp)
      toast('Backup exported', {
        description: `${pluralize(backup.data.sessions.length, 'session')} and ${pluralize(backup.data.setLogs.length, 'set')} written to ${backupFileName()}.`,
        tone: 'success',
      })
    } catch {
      toast('Could not export backup', { tone: 'danger' })
    } finally {
      setExporting(false)
    }
  }

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setImportError(null)
    try {
      const text = await file.text()
      const result = parseBackup(text)
      if (!result.ok) {
        setImportError({ message: result.error, issues: result.issues })
        toast('Backup rejected', { description: result.error, tone: 'danger' })
        return
      }
      setPendingImport({ fileName: file.name, backup: result.backup })
    } catch {
      setImportError({ message: 'That file could not be read.', issues: [] })
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleRestore = async () => {
    if (!pendingImport) return
    setRestoring(true)
    try {
      await restoreBackup(pendingImport.backup)
      await loadSettings()
      toast('Backup restored', { description: 'Reloading your log…', tone: 'success' })
      window.setTimeout(() => window.location.reload(), 500)
    } catch {
      toast('Restore failed', {
        description: 'Nothing was changed. Check that the file is a complete Forma backup.',
        tone: 'danger',
      })
      setRestoring(false)
    }
  }

  const handleReset = async () => {
    setResetting(true)
    try {
      await clearAllData()
      try {
        localStorage.removeItem(LAST_BACKUP_KEY)
        Object.keys(localStorage)
          .filter((key) => key.startsWith('forma-recovery-'))
          .forEach((key) => localStorage.removeItem(key))
      } catch {
        // Clearing transient UI state is best-effort.
      }
      toast('Local data cleared', { description: 'Reloading a fresh copy of Forma…', tone: 'success' })
      window.setTimeout(() => window.location.reload(), 500)
    } catch {
      toast('Could not clear data', { tone: 'danger' })
      setResetting(false)
    }
  }

  const usagePercent =
    storage && storage.quota > 0 ? Math.min(100, Math.max(0.4, (storage.usage / storage.quota) * 100)) : 0

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Settings"
        title="Yours, locally."
        description="Preferences, install, and a portable JSON copy of everything you have logged. No account, no cloud."
        actions={<Badge tone="emerald">On device</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr] lg:items-start">
        <div className="space-y-4">
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] text-emerald-300">
                <UserRound className="h-3.5 w-3.5" />
              </span>
              <div>
                <SectionLabel>Profile</SectionLabel>
                <p className="text-[10px] text-faint">Shown on the dashboard and sidebar.</p>
              </div>
            </div>

            <label className="mt-5 block">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-faint">Display name</span>
              <input
                value={name}
                maxLength={40}
                onChange={(event) => setName(event.target.value)}
                onBlur={commitName}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.currentTarget.blur()
                }}
                className="mt-2 h-11 w-full rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 text-[13px] text-chalk placeholder:text-faint/60 focus:border-emerald-500/30 focus:bg-white/[0.035] focus:outline-none"
                placeholder="Athlete"
              />
            </label>

            <div className="mt-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-faint">Load unit</p>
              <div className="mt-2 flex gap-1 rounded-xl border border-white/[0.06] bg-white/[0.02] p-1">
                {(['kg', 'lb'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => void saveSettings({ unit })}
                    className={cn(
                      'flex-1 rounded-lg py-2 text-[11px] font-semibold uppercase tracking-[0.08em] transition',
                      settings.unit === unit
                        ? 'bg-emerald-500/10 text-emerald-300'
                        : 'text-faint hover:text-muted',
                    )}
                  >
                    {unit === 'kg' ? 'Kilograms' : 'Pounds'}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[9.5px] text-faint">
                Loads are saved in kilograms and shown in your chosen unit.
              </p>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-xl border border-sky-400/20 bg-sky-400/[0.07] text-sky-300">
                <Timer className="h-3.5 w-3.5" />
              </span>
              <div>
                <SectionLabel>Session feedback</SectionLabel>
                <p className="text-[10px] text-faint">Timers run on wall-clock time, even in the background.</p>
              </div>
            </div>

            <div className="mt-3 divide-y divide-white/[0.05]">
              <Toggle
                label="Sound cues"
                description="Chime when rest ends and a quiet tick when a set is logged."
                checked={settings.soundEnabled}
                onChange={(soundEnabled) => {
                  void saveSettings({ soundEnabled })
                  if (soundEnabled) playRestComplete()
                }}
              />
              <Toggle
                label="Haptics"
                description="Short vibration on set completion and rest expiry."
                checked={settings.vibrationEnabled}
                onChange={(vibrationEnabled) => {
                  void saveSettings({ vibrationEnabled })
                  if (vibrationEnabled) vibrate(28)
                }}
              />
              <Toggle
                label="Keep screen awake"
                description="Requests a wake lock during an active session where supported."
                checked={settings.wakeLockEnabled}
                onChange={(wakeLockEnabled) => void saveSettings({ wakeLockEnabled })}
              />
              <Toggle
                label="Auto-start rest"
                description="Begin the rest timer as soon as a set is confirmed."
                checked={settings.autoStartRest}
                onChange={(autoStartRest) => void saveSettings({ autoStartRest })}
              />
            </div>

            <div className="mt-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-faint">Default rest length</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {REST_OPTIONS.map((seconds) => (
                  <button
                    key={seconds}
                    type="button"
                    onClick={() => void saveSettings({ defaultRestSec: seconds })}
                    className={cn(
                      'rounded-xl border px-3 py-2 text-[11px] font-semibold tabular transition',
                      settings.defaultRestSec === seconds
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        : 'border-white/[0.06] bg-white/[0.02] text-faint hover:border-white/10 hover:text-muted',
                    )}
                  >
                    {seconds}s
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[9.5px] text-faint">
                Used for manual rest and recovery holds. Paired sets still follow the program's prescribed rests.
              </p>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-muted">
                <Database className="h-3.5 w-3.5" />
              </span>
              <div>
                <SectionLabel>Backup &amp; restore</SectionLabel>
                <p className="text-[10px] text-faint">One JSON file. Validated before anything is replaced.</p>
              </div>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <Button
                variant="secondary"
                onClick={() => void handleExport()}
                loading={exporting}
                icon={<Download className="h-4 w-4" />}
              >
                Export backup
              </Button>
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                icon={<Upload className="h-4 w-4" />}
              >
                Restore from file
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                aria-label="Choose a Forma backup file"
                onChange={(event) => void handleFile(event.target.files?.[0])}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[9.5px] text-faint">
              <span>
                {lastBackup
                  ? `Last export ${new Date(lastBackup).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
                  : 'No export yet'}
              </span>
              {storage && (
                <span className="inline-flex items-center gap-1">
                  <HardDrive className="h-3 w-3" />
                  {formatBytes(storage.usage)} used
                  <span className="text-white/15">·</span>
                  {formatBytes(storage.quota)} available
                </span>
              )}
            </div>
            {storage && (
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-emerald-500/70" style={{ width: `${usagePercent}%` }} />
              </div>
            )}

            {importError && (
              <div className="mt-3 rounded-xl border border-rose-500/20 bg-rose-500/[0.05] px-3.5 py-3">
                <p className="text-[11px] font-semibold text-rose-200/90">{importError.message}</p>
                {importError.issues.length > 0 && (
                  <ul className="mt-1.5 space-y-0.5 text-[9.5px] text-rose-200/60">
                    {importError.issues.map((issue) => (
                      <li key={issue}>{issue}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <p className="mt-3 flex items-start gap-1.5 text-[9.5px] leading-relaxed text-faint">
              <Info className="mt-0.5 h-3 w-3 shrink-0" />
              Restoring replaces every session, set, and custom movement on this device. Keep the exported file
              somewhere safe.
            </p>
          </Card>
        </div>

        <div className="space-y-4">
          <Card tone="glow" className="p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-xl border border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-300">
                <Smartphone className="h-3.5 w-3.5" />
              </span>
              <div>
                <SectionLabel>Install</SectionLabel>
                <p className="text-[10px] text-faint">Full-screen, offline, no app store.</p>
              </div>
            </div>

            {installed ? (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] px-3.5 py-3">
                <Check className="h-4 w-4 text-emerald-300" />
                <p className="text-[11px] font-semibold text-emerald-200/90">Installed on this device</p>
              </div>
            ) : canInstall ? (
              <Button
                fullWidth
                className="mt-4"
                onClick={() => void promptInstall()}
                icon={<Smartphone className="h-4 w-4" />}
              >
                Install Forma
              </Button>
            ) : iosHint ? (
              <div className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
                <p className="text-[11px] font-semibold text-chalk">Add to Home Screen</p>
                <p className="mt-1 text-[10px] leading-relaxed text-muted">
                  In Safari: tap Share, then “Add to Home Screen”. Forma opens full-screen and keeps working offline.
                </p>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
                <p className="text-[11px] font-semibold text-chalk">Use your browser’s install action</p>
                <p className="mt-1 text-[10px] leading-relaxed text-muted">
                  Look for the install icon in the address bar, or choose “Install app” from the browser menu.
                </p>
              </div>
            )}

            <dl className="mt-4 space-y-2 text-[10px]">
              <div className="flex items-center justify-between">
                <dt className="text-faint">Version</dt>
                <dd className="font-semibold text-muted">1.0.0</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-faint">Mode</dt>
                <dd className="inline-flex items-center gap-1.5 font-semibold text-muted">
                  {isStandalone() ? 'Standalone' : 'Browser'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-faint">Network</dt>
                <dd className="inline-flex items-center gap-1.5 font-semibold text-emerald-300/80">
                  <CloudOff className="h-3 w-3" />
                  Local-first
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5">
            <SectionLabel>Privacy</SectionLabel>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Everything lives in IndexedDB on this device. There is no account, no analytics, and no network call
              carrying your training data.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone="neutral">
                <MoonStar className="h-2.5 w-2.5" /> Offline
              </Badge>
              <Badge tone="neutral">
                <Volume2 className="h-2.5 w-2.5" /> Synthesized audio
              </Badge>
              <Badge tone="neutral">
                <Vibrate className="h-2.5 w-2.5" /> Haptics
              </Badge>
            </div>
          </Card>

          <Card className="p-5">
            <SectionLabel>Danger zone</SectionLabel>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Clear every session, set, custom exercise, and preference from this device. Export a backup first.
            </p>
            <Button
              variant="danger"
              fullWidth
              className="mt-3"
              onClick={() => setConfirmReset(true)}
              icon={<Trash2 className="h-4 w-4" />}
            >
              Reset local data
            </Button>
          </Card>
        </div>
      </div>

      <Modal
        open={Boolean(pendingImport)}
        onClose={() => setPendingImport(null)}
        title="Restore this backup?"
        description={
          pendingImport
            ? `${pendingImport.fileName} · exported ${new Date(pendingImport.backup.exportedAt).toLocaleString()}`
            : undefined
        }
        size="sm"
        footer={
          <div className="flex gap-2">
            <Button variant="ghost" fullWidth onClick={() => setPendingImport(null)}>
              Cancel
            </Button>
            <Button variant="primary" fullWidth loading={restoring} onClick={() => void handleRestore()}>
              Replace local data
            </Button>
          </div>
        }
      >
        {pendingImport && (
          <>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Sessions', value: backupSummary(pendingImport.backup).sessions },
                { label: 'Sets', value: backupSummary(pendingImport.backup).setLogs },
                { label: 'Custom', value: backupSummary(pendingImport.backup).custom },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-faint">{item.label}</p>
                  <p className="mt-1 font-display text-lg font-semibold text-chalk">{item.value}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 rounded-xl border border-amber-400/15 bg-amber-400/[0.05] px-3 py-2.5 text-[10px] leading-relaxed text-amber-200/70">
              This replaces the log currently on this device. The file has already passed schema validation.
            </p>
          </>
        )}
      </Modal>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset everything?"
        description="This cannot be undone unless you exported a backup."
        size="sm"
        footer={
          <div className="flex gap-2">
            <Button variant="ghost" fullWidth onClick={() => setConfirmReset(false)}>
              Keep my log
            </Button>
            <Button variant="danger" fullWidth loading={resetting} onClick={() => void handleReset()}>
              Delete local data
            </Button>
          </div>
        }
      >
        <ul className="space-y-1.5 text-[11px] text-muted">
          {['All sessions and set logs', 'Custom exercises', 'Preferences and display name', 'Cached app data'].map(
            (item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-rose-400/70" />
                {item}
              </li>
            ),
          )}
        </ul>
      </Modal>
    </div>
  )
}
