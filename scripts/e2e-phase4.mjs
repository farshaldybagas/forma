import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const BASE = 'http://localhost:5173'
const OUT = 'C:\\Users\\farsh\\AppData\\Local\\Temp\\opencode\\forma-shots'
const errors = []
let failures = 0

function check(label, condition, detail = '') {
  if (condition) {
    console.log(`PASS ${label}`)
  } else {
    failures += 1
    console.log(`FAIL ${label}${detail ? ` — ${detail}` : ''}`)
  }
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
const page = await context.newPage()
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text())
})
page.on('pageerror', (error) => errors.push(error.message))

await page.goto(`${BASE}/#/`, { waitUntil: 'networkidle' })
await page.waitForTimeout(500)

// Seed two sessions directly in IndexedDB, then remount so Dexie sees them.
await page.evaluate(async () => {
  const open = indexedDB.open('forma')
  const db = await new Promise((resolve, reject) => {
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
  await new Promise((resolve) => {
    const tx = db.transaction(['sessions', 'setLogs'], 'readwrite')
    const now = new Date()
    const pad = (n) => String(n).padStart(2, '0')
    const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    const today = key(now)
    const yesterdayDate = new Date(now)
    yesterdayDate.setDate(now.getDate() - 1)
    const yesterday = key(yesterdayDate)
    const sessions = [
      {
        id: 'e2e_ses_1', date: today, dayId: 'day-upper-a', dayTitle: 'Upper A', daySlug: 'upper-a',
        kind: 'strength', status: 'completed', startedAt: `${today}T09:00:00.000Z`,
        completedAt: `${today}T09:50:00.000Z`, durationSec: 3000,
        cursor: { pairIndex: 0, exerciseIndex: 0, setNumber: 1 },
        totalSets: 3, totalReps: 24, totalVolumeKg: 1440, feeling: 4,
      },
      {
        id: 'e2e_ses_2', date: yesterday, dayId: 'day-lower-a', dayTitle: 'Lower A', daySlug: 'lower-a',
        kind: 'strength', status: 'completed', startedAt: `${yesterday}T09:00:00.000Z`,
        completedAt: `${yesterday}T09:55:00.000Z`, durationSec: 3300,
        cursor: { pairIndex: 0, exerciseIndex: 0, setNumber: 1 },
        totalSets: 2, totalReps: 16, totalVolumeKg: 1200,
      },
    ]
    const logs = [
      ['e2e_set_1', 'e2e_ses_1', today, 'barbell-bench-press', 'Barbell Bench Press', 'A', 1, 8, 60, ['chest'], ['triceps']],
      ['e2e_set_2', 'e2e_ses_1', today, 'barbell-bench-press', 'Barbell Bench Press', 'A', 2, 8, 60, ['chest'], ['triceps']],
      ['e2e_set_3', 'e2e_ses_1', today, 'chest-supported-row', 'Chest-Supported Row', 'A', 1, 8, 60, ['upperBack'], ['biceps']],
      ['e2e_set_4', 'e2e_ses_2', yesterday, 'barbell-back-squat', 'Barbell Back Squat', 'A', 1, 8, 80, ['quads'], ['glutes']],
      ['e2e_set_5', 'e2e_ses_2', yesterday, 'romanian-deadlift', 'Romanian Deadlift', 'A', 1, 8, 70, ['hamstrings'], ['glutes']],
    ].map(([id, sessionId, date, exerciseId, exerciseName, pairLabel, setNumber, reps, weight, primaryMuscles, secondaryMuscles]) => ({
      id, sessionId, date, exerciseId, exerciseName,
      pairId: `${sessionId}-pair`, pairLabel, setNumber,
      targetReps: reps, actualReps: reps, weightKg: weight, unit: 'reps',
      completedAt: `${date}T09:10:00.000Z`, primaryMuscles, secondaryMuscles, isRecovery: false,
    }))
    sessions.forEach((session) => tx.objectStore('sessions').put(session))
    logs.forEach((log) => tx.objectStore('setLogs').put(log))
    tx.oncomplete = resolve
  })
})
await page.reload({ waitUntil: 'networkidle' })

// Profile name and a preference, then confirm persistence across a reload.
await page.goto(`${BASE}/#/settings`, { waitUntil: 'networkidle' })
const nameInput = page.locator('input[placeholder="Athlete"]')
await nameInput.fill('Backup Tester')
await nameInput.blur()
const soundToggle = page.getByRole('switch', { name: 'Sound cues' })
check('sound starts enabled', (await soundToggle.getAttribute('aria-checked')) === 'true')
await soundToggle.click()
await page.waitForTimeout(250)
check('sound toggles off', (await soundToggle.getAttribute('aria-checked')) === 'false')

await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(500)
check('display name persists', (await nameInput.inputValue()) === 'Backup Tester', await nameInput.inputValue())
check('sound preference persists', (await soundToggle.getAttribute('aria-checked')) === 'false')

// Export.
const downloadPromise = page.waitForEvent('download')
await page.getByRole('button', { name: 'Export backup' }).click()
const download = await downloadPromise
const backupPath = `${OUT}\\${download.suggestedFilename()}`
await download.saveAs(backupPath)
const backupJson = JSON.parse(await readFile(backupPath, 'utf8'))
check('export is a Forma backup', backupJson.app === 'forma' && backupJson.version === 1)
check('export contains sessions', backupJson.data.sessions.length === 2, String(backupJson.data.sessions.length))
check('export contains sets', backupJson.data.setLogs.length === 5, String(backupJson.data.setLogs.length))
check('export contains preferences', backupJson.data.settings?.displayName === 'Backup Tester')

// Reject a malformed file before restoring the real one.
await page.locator('input[type="file"]').setInputFiles({
  name: 'broken.json',
  mimeType: 'application/json',
  buffer: Buffer.from('{"app":"forma","version":1}'),
})
await page.waitForTimeout(300)
check(
  'invalid import is rejected',
  await page.getByText('This file does not look like a Forma backup.').first().isVisible(),
)

// Reset local data through the UI.
await page.getByRole('button', { name: 'Reset local data' }).click()
await page.getByRole('button', { name: 'Delete local data' }).click()
await page.waitForTimeout(1600)
await page.waitForLoadState('networkidle')
check('reset restores the default name', (await nameInput.inputValue()) === 'Athlete', await nameInput.inputValue())
await page.goto(`${BASE}/#/progress`, { waitUntil: 'networkidle' })
await page.waitForTimeout(900)
const emptyStats = await page.getByText('Sets all-time', { exact: true }).locator('..').locator('..').innerText()
check('reset clears the log', emptyStats.includes('0'), emptyStats)

// Restore the exported file.
await page.goto(`${BASE}/#/settings`, { waitUntil: 'networkidle' })
await page.locator('input[type="file"]').setInputFiles(backupPath)
await page.waitForTimeout(300)
check('restore preview opens', await page.getByText('Restore this backup?').isVisible())
await page.getByRole('button', { name: 'Replace local data' }).click()
await page.waitForTimeout(1800)
await page.waitForLoadState('networkidle')
check('restore brings the name back', (await nameInput.inputValue()) === 'Backup Tester', await nameInput.inputValue())
check('restore brings the preference back', (await soundToggle.getAttribute('aria-checked')) === 'false')
await page.goto(`${BASE}/#/progress`, { waitUntil: 'networkidle' })
await page.waitForTimeout(1200)
const statsText = await page.locator('main').innerText()
const restoredSets = await page.getByText('Sets all-time', { exact: true }).locator('..').locator('..').innerText()
check('restore brings sets back', /(^|\n)5(\n|$)/.test(restoredSets), restoredSets)
check('restore brings 28-day consistency back', statsText.includes('7%'), statsText.slice(0, 200))
check('heatmap counts restored sets', !statsText.includes('0 active days'))

await page.screenshot({ path: `${OUT}\\20-progress-restored.png`, fullPage: true })
await page.goto(`${BASE}/#/settings`, { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
await page.screenshot({ path: `${OUT}\\21-settings-restored.png`, fullPage: true })

const realBackup = `${OUT}\\forma-backup-fixture.json`
await writeFile(realBackup, JSON.stringify(backupJson, null, 2))

console.log('CONSOLE ERRORS', JSON.stringify(errors, null, 2))
console.log(failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`)
await browser.close()
process.exit(failures === 0 ? 0 : 1)
