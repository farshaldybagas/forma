import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = 'C:\\Users\\farsh\\AppData\\Local\\Temp\\opencode\\forma-shots'
await mkdir(OUT, { recursive: true })

const browser = await chromium.launch({ executablePath: CHROME, headless: true })
const errors = []

async function makePage(viewport, name) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: viewport.width < 600 })
  const page = await context.newPage()
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`[${name}] console: ${message.text()}`)
  })
  page.on('pageerror', (error) => errors.push(`[${name}] pageerror: ${error.message}`))
  return { context, page }
}

const desktop = await makePage({ width: 1440, height: 1100 }, 'desktop')
await desktop.page.goto('http://localhost:5173/#/', { waitUntil: 'networkidle' })
await desktop.page.waitForTimeout(800)
await desktop.page.screenshot({ path: `${OUT}\\01-dashboard-desktop.png`, fullPage: true })

const mobile = await makePage({ width: 390, height: 844 }, 'mobile')
await mobile.page.goto('http://localhost:5173/#/', { waitUntil: 'networkidle' })
await mobile.page.waitForTimeout(600)
await mobile.page.screenshot({ path: `${OUT}\\02-dashboard-mobile.png`, fullPage: true })

await desktop.page.goto('http://localhost:5173/#/program', { waitUntil: 'networkidle' })
await desktop.page.waitForTimeout(500)
await desktop.page.screenshot({ path: `${OUT}\\03-program.png`, fullPage: true })

await desktop.page.goto('http://localhost:5173/#/day/upper-a', { waitUntil: 'networkidle' })
await desktop.page.waitForTimeout(500)
await desktop.page.screenshot({ path: `${OUT}\\04-day-upper-a.png`, fullPage: true })

const start = desktop.page.getByRole('button', { name: /Start session/i }).last()
console.log('start buttons', await desktop.page.getByRole('button', { name: /Start session/i }).count())
await start.click()
await desktop.page.waitForTimeout(1200)
console.log('session url', desktop.page.url())
await desktop.page.screenshot({ path: `${OUT}\\05-session.png`, fullPage: true })

const logButton = desktop.page.getByRole('button', { name: /Log set/i }).first()
if (await logButton.count()) {
  await logButton.click()
  await desktop.page.waitForTimeout(900)
  await desktop.page.screenshot({ path: `${OUT}\\06-rest-overlay.png`, fullPage: true })
  const plus = desktop.page.getByRole('button', { name: /\+30 sec/i })
  if (await plus.count()) {
    await plus.click()
    await desktop.page.waitForTimeout(300)
    await plus.click()
    await desktop.page.waitForTimeout(300)
    await desktop.page.screenshot({ path: `${OUT}\\07-rest-stacked.png`, fullPage: true })
  }
  const skip = desktop.page.getByRole('button', { name: /Skip rest/i })
  if (await skip.count()) await skip.click()
  await desktop.page.waitForTimeout(600)
  await desktop.page.screenshot({ path: `${OUT}\\08-session-next.png`, fullPage: true })
}

await mobile.page.goto('http://localhost:5173/#/day/upper-a', { waitUntil: 'networkidle' })
await mobile.page.waitForTimeout(500)
await mobile.page.screenshot({ path: `${OUT}\\09-day-mobile.png`, fullPage: true })

console.log('ERRORS:', JSON.stringify(errors, null, 2))
await browser.close()
