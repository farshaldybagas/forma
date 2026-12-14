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

const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${ok || !detail ? '' : ` — ${detail}`}`)
  if (!ok) errors.push(label)
}

// Switch the preference to pounds.
await page.goto('http://localhost:5173/#/settings', { waitUntil: 'networkidle' })
await page.getByRole('button', { name: 'Pounds' }).click()
await page.waitForTimeout(400)
const settingsText = await page.locator('main').innerText()
check('unit preference can be set to pounds', settingsText.includes('chosen unit'))

// Start a session and enter a load in pounds.
await page.goto('http://localhost:5173/#/day/upper-a', { waitUntil: 'networkidle' })
await page.getByRole('button', { name: /^Start session$/ }).click()
await page.waitForTimeout(900)

const stepper = page.getByRole('button', { name: 'Increase weight' }).locator('xpath=..')
await page.getByRole('button', { name: 'Increase weight' }).click()
await page.getByRole('button', { name: 'Increase weight' }).click()
await page.waitForTimeout(200)
const stepperText = await stepper.innerText()
check('load stepper reads in pounds', /10\s*lb/.test(stepperText), stepperText)

await page.getByRole('button', { name: /Log set/i }).click()
await page.waitForTimeout(700)

// The stored value must still be kilograms (10 lb ≈ 4.54 kg).
const stored = await page.evaluate(async () => {
  const open = indexedDB.open('forma')
  const db = await new Promise((resolve, reject) => {
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
  const tx = db.transaction('setLogs', 'readonly')
  const request = tx.objectStore('setLogs').getAll()
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
})
const first = stored[0]
check('pound entry is stored as kilograms', Math.abs(first.weightKg - 4.54) < 0.02, String(first?.weightKg))

// Finish the session and confirm the summary renders pounds.
await page.getByRole('button', { name: /Skip rest/i }).click()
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
  await page.waitForTimeout(220)
  const skip = page.getByRole('button', { name: /Skip rest/i })
  if (await skip.count()) {
    await skip.click()
    await page.waitForTimeout(160)
  }
}
await page.waitForTimeout(900)
const summary = await page.locator('body').innerText()
check('summary shows pound loads', summary.includes('10lb top set'), summary.match(/\d+(\.\d+)?\s*(kg|lb)/g)?.join(', '))
check('summary does not fall back to kg loads', !/\d+(\.\d+)?\s*kg top set/.test(summary))
await page.screenshot({ path: `${OUT}\\22-summary-pounds.png`, fullPage: true })

// Volume follows the same unit preference.
check('volume uses the chosen unit', /\d+lb/.test(summary) && !/\d+kg/.test(summary), summary.match(/\d+(\.\d+)?\s*(kg|lb)/g)?.join(', '))

await page.getByRole('button', { name: /Save session/ }).click()
await page.waitForTimeout(1200)

await page.goto('http://localhost:5173/#/library/barbell-bench-press', { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
const detail = await page.locator('main').innerText()
check('exercise history shows pound loads', detail.includes('10lb'))
await page.screenshot({ path: `${OUT}\\23-exercise-pounds.png`, fullPage: true })

console.log('ERRORS', errors)
await browser.close()
if (errors.length) process.exit(1)
