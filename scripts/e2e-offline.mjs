import { chromium } from 'playwright'

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const BASE = 'http://localhost:4173'
const OUT = 'C:\\Users\\farsh\\AppData\\Local\\Temp\\opencode\\forma-shots'
const errors = []
let failures = 0

function check(label, condition, detail = '') {
  if (condition) console.log(`PASS ${label}`)
  else {
    failures += 1
    console.log(`FAIL ${label}${detail ? ` — ${detail}` : ''}`)
  }
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
const page = await context.newPage()
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text())
})
page.on('pageerror', (error) => errors.push(error.message))

await page.goto(`${BASE}/#/`, { waitUntil: 'networkidle' })
await page.waitForTimeout(2000)

const manifest = await page.evaluate(async () => {
  const link = document.querySelector('link[rel="manifest"]')
  if (!link) return null
  const response = await fetch(link.href)
  return response.ok ? response.json() : null
})
check('manifest is served', Boolean(manifest?.name), JSON.stringify(manifest?.name))
check('manifest is installable', manifest?.display === 'standalone' && manifest?.icons?.length >= 2)
check('theme colour is set', manifest?.theme_color === '#090c0b')

let controlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller))
if (!controlled) {
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
  controlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller))
}
check('service worker controls the page', controlled)

const registration = await page.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return null
  const reg = await navigator.serviceWorker.getRegistration()
  return reg ? { scope: reg.scope, active: Boolean(reg.active) } : null
})
check('service worker is active', Boolean(registration?.active), JSON.stringify(registration))

await page.evaluate(async () => {
  const cacheKeys = await caches.keys()
  window.__formaCaches = cacheKeys
})
const cacheKeys = await page.evaluate(() => window.__formaCaches)
check('precache exists', Array.isArray(cacheKeys) && cacheKeys.length > 0, JSON.stringify(cacheKeys))

await context.setOffline(true)
await page.reload({ waitUntil: 'domcontentloaded' })
await page.waitForTimeout(2500)
const offlineText = await page.locator('main').innerText()
check('app loads offline', offlineText.includes('TODAY') || offlineText.includes('Today'), offlineText.slice(0, 120))
check('offline greeting renders', offlineText.includes('Athlete') || offlineText.includes('Good'))

await page.evaluate(() => {
  window.location.hash = '#/library'
})
await page.waitForTimeout(2000)
const libraryText = await page.locator('main').innerText()
check('exercise library loads offline', libraryText.includes('movement catalogue') && libraryText.includes('Barbell Bench Press'), libraryText.slice(0, 160))

await page.evaluate(() => {
  window.location.hash = '#/progress'
})
await page.waitForTimeout(2500)
const progressText = await page.locator('main').innerText()
check('progress page loads offline', progressText.includes('Consistency takes shape.'))
check('3D body map renders offline', progressText.toLowerCase().includes('weekly map'), progressText.slice(0, 160))
check('body map is not stuck loading', !progressText.toLowerCase().includes('loading body map'))
const hasCanvas = await page.locator('canvas').count()
check('WebGL canvas mounts offline', hasCanvas > 0, String(hasCanvas))

await page.evaluate(() => {
  window.location.hash = '#/settings'
})
await page.waitForTimeout(1200)
const settingsText = await page.locator('main').innerText()
check('settings page loads offline', settingsText.includes('Yours, locally.'))
check('backup tools available offline', settingsText.includes('Export backup'))

await page.screenshot({ path: `${OUT}\\22-offline-settings.png`, fullPage: true })

await context.setOffline(false)
console.log('CONSOLE ERRORS', JSON.stringify(errors.filter((entry) => !entry.includes('Failed to load resource')), null, 2))
console.log(failures === 0 ? 'ALL OFFLINE CHECKS PASSED' : `${failures} CHECK(S) FAILED`)
await browser.close()
process.exit(failures === 0 ? 0 : 1)
