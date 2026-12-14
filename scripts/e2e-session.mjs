import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = 'C:\\Users\\farsh\\AppData\\Local\\Temp\\opencode\\forma-shots'
await mkdir(OUT, { recursive: true })

const browser = await chromium.launch({ executablePath: CHROME, headless: true })
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true })
const page = await context.newPage()
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(e.message))

await page.goto('http://localhost:5173/#/day/upper-a', { waitUntil: 'networkidle' })
await page.getByRole('button', { name: /^Start session$/ }).click()
await page.waitForTimeout(900)
console.log('session started', page.url())
await page.screenshot({ path: `${OUT}\\10-session-mobile.png`, fullPage: true })

// Adjust the first set upward, add load, and log it.
await page.getByRole('button', { name: 'Increase actual reps' }).click()
await page.getByRole('button', { name: 'Increase actual reps' }).click()
await page.getByRole('button', { name: 'Increase weight' }).click()
const displayReps = await page.getByRole('button', { name: /Log set/i }).innerText()
console.log('cta after adjust:', displayReps)
await page.getByRole('button', { name: /Log set/i }).click()
await page.waitForTimeout(700)

const timerTextBefore = await page.locator('[role="dialog"][aria-label="Rest timer"]').innerText()
await page.getByRole('button', { name: /\+30 sec/i }).click()
await page.waitForTimeout(250)
await page.getByRole('button', { name: /\+30 sec/i }).click()
await page.waitForTimeout(350)
const timerTextAfter = await page.locator('[role="dialog"][aria-label="Rest timer"]').innerText()
console.log('timer before:', timerTextBefore.replace(/\n/g, ' | '))
console.log('timer after:', timerTextAfter.replace(/\n/g, ' | '))
await page.getByRole('button', { name: /Skip rest/i }).click()
await page.waitForTimeout(400)

// The second side of the pair must earn the long pair rest, not a transition.
await page.getByRole('button', { name: /Log set/i }).click()
await page.waitForTimeout(700)
const pairRestText = await page.locator('[role="dialog"][aria-label="Rest timer"]').innerText()
console.log('pair rest after A2:', pairRestText.replace(/\n/g, ' | '))
if (!/Round 2/.test(pairRestText)) errors.push(`A2 rest label missing Round 2: ${pairRestText}`)
const restMatch = pairRestText.match(/(\d{2}):(\d{2})/)
const restSeconds = restMatch ? Number(restMatch[1]) * 60 + Number(restMatch[2]) : 0
if (restSeconds < 90) errors.push(`A2 rest is not the long pair rest: ${pairRestText}`)
await page.getByRole('button', { name: /Skip rest/i }).click()
await page.waitForTimeout(400)

// Finish all remaining sets, skipping rests.
let guard = 0
while (guard < 40) {
  guard += 1
  if (page.url().includes('/summary')) break
  const log = page.getByRole('button', { name: /Log set/i })
  if (!(await log.count())) {
    await page.waitForTimeout(300)
    continue
  }
  await log.click()
  await page.waitForTimeout(240)
  const skip = page.getByRole('button', { name: /Skip rest/i })
  if (await skip.count()) {
    await skip.click()
    await page.waitForTimeout(180)
  }
}
await page.waitForTimeout(900)
console.log('after sets url', page.url())
await page.screenshot({ path: `${OUT}\\11-summary-mobile.png`, fullPage: true })

const text = await page.locator('body').innerText()
console.log('summary contains Upper A:', text.includes('Upper A'), '| sets 26:', text.includes('26'))

// Fill feeling + notes and save.
const strong = page.getByRole('button', { name: /Strong/ })
if (await strong.count()) await strong.click()
const notes = page.locator('#session-notes')
if (await notes.count()) await notes.fill('Felt strong. Bench moved clean; rows need a longer pause.')
const save = page.getByRole('button', { name: /^Save session$/ })
if (await save.count()) {
  await save.click()
  await page.waitForTimeout(1300)
}
console.log('after save url', page.url())
await page.screenshot({ path: `${OUT}\\12-dashboard-after-mobile.png`, fullPage: true })

const dbInfo = await page.evaluate(async () => {
  const open = indexedDB.open('forma')
  const db = await new Promise((resolve, reject) => {
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
  const tx = db.transaction(['sessions', 'setLogs'], 'readonly')
  const sessionsReq = tx.objectStore('sessions').getAll()
  const logsReq = tx.objectStore('setLogs').getAll()
  const sessions = await new Promise((resolve, reject) => {
    sessionsReq.onsuccess = () => resolve(sessionsReq.result)
    logsReq.onsuccess = () => resolve(logsReq.result)
    sessionsReq.onerror = () => reject(sessionsReq.error)
    logsReq.onerror = () => reject(logsReq.error)
  })
  const logs = await new Promise((resolve) => {
    logsReq.onsuccess = () => resolve(logsReq.result)
  })
  return {
    sessions: sessions.map((s) => ({
      id: s.id,
      status: s.status,
      day: s.dayTitle,
      sets: s.totalSets,
      reps: s.totalReps,
      volume: s.totalVolumeKg,
      duration: s.durationSec,
      notes: s.notes,
      feeling: s.feeling,
    })),
    logCount: logs.length,
    firstLog: logs[0],
    lastLog: logs[logs.length - 1],
  }
})
console.log('DB', JSON.stringify(dbInfo, null, 2))
console.log('ERRORS', JSON.stringify(errors, null, 2))

await browser.close()
