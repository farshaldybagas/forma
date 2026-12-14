import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = 'C:\\Users\\farsh\\AppData\\Local\\Temp\\opencode\\forma-shots'
await mkdir(OUT, { recursive: true })

const browser = await chromium.launch({ executablePath: CHROME, headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 })
const page = await context.newPage()
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(e.message))

await page.goto('http://localhost:5173/#/', { waitUntil: 'networkidle' })
await page.waitForTimeout(700)

await page.evaluate(async () => {
  const open = indexedDB.open('forma')
  const db = await new Promise((resolve, reject) => {
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
  const tx = db.transaction(['sessions', 'setLogs'], 'readwrite')
  const sessionsStore = tx.objectStore('sessions')
  const logsStore = tx.objectStore('setLogs')

  const pad = (n) => String(n).padStart(2, '0')
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const dayPlans = {
    1: { id: 'day-upper-a', title: 'Upper A', slug: 'upper-a', kind: 'strength', pairs: [['barbell-bench-press', 'chest', 'triceps', 'A'], ['chest-supported-row', 'upperBack', 'biceps', 'A'], ['standing-overhead-press', 'shoulders', 'triceps', 'B'], ['lat-pulldown', 'lats', 'biceps', 'B'], ['dumbbell-lateral-raise', 'shoulders', 'traps', 'C'], ['cable-triceps-pushdown', 'triceps', 'forearms', 'D']] },
    2: { id: 'day-lower-a', title: 'Lower A', slug: 'lower-a', kind: 'strength', pairs: [['barbell-back-squat', 'quads', 'glutes', 'A'], ['romanian-deadlift', 'hamstrings', 'glutes', 'A'], ['bulgarian-split-squat', 'quads', 'glutes', 'B'], ['lying-leg-curl', 'hamstrings', 'calves', 'B'], ['leg-extension', 'quads', 'abs', 'C'], ['standing-calf-raise', 'calves', 'abs', 'D']] },
    3: { id: 'day-rest', title: 'Active Rest', slug: 'rest', kind: 'recovery', pairs: [] },
    4: { id: 'day-upper-b', title: 'Upper B', slug: 'upper-b', kind: 'strength', pairs: [['weighted-pull-up', 'lats', 'biceps', 'A'], ['incline-dumbbell-press', 'chest', 'shoulders', 'A'], ['seated-cable-row', 'upperBack', 'lats', 'B'], ['dumbbell-shoulder-press', 'shoulders', 'triceps', 'B'], ['reverse-pec-deck', 'shoulders', 'upperBack', 'C'], ['skull-crusher', 'triceps', 'forearms', 'D']] },
    5: { id: 'day-lower-b', title: 'Lower B', slug: 'lower-b', kind: 'strength', pairs: [['barbell-deadlift', 'hamstrings', 'glutes', 'A'], ['front-squat', 'quads', 'abs', 'A'], ['barbell-hip-thrust', 'glutes', 'hamstrings', 'B'], ['nordic-hamstring-curl', 'hamstrings', 'calves', 'B'], ['seated-calf-raise', 'calves', 'abs', 'C'], ['pallof-press', 'obliques', 'abs', 'D']] },
    6: { id: 'day-full-rest', title: 'Full Rest', slug: 'full-rest', kind: 'rest', pairs: [] },
    0: { id: 'day-mobility', title: 'Mobility', slug: 'mobility', kind: 'mobility', pairs: [] },
  }
  const names = {
    'barbell-bench-press': 'Barbell Bench Press', 'chest-supported-row': 'Chest-Supported Row',
    'standing-overhead-press': 'Standing Overhead Press', 'lat-pulldown': 'Lat Pulldown',
    'dumbbell-lateral-raise': 'Dumbbell Lateral Raise', 'cable-triceps-pushdown': 'Cable Triceps Pushdown',
    'barbell-back-squat': 'Barbell Back Squat', 'romanian-deadlift': 'Romanian Deadlift',
    'bulgarian-split-squat': 'Bulgarian Split Squat', 'lying-leg-curl': 'Lying Leg Curl',
    'leg-extension': 'Leg Extension', 'standing-calf-raise': 'Standing Calf Raise',
    'weighted-pull-up': 'Weighted Pull-Up', 'incline-dumbbell-press': 'Incline Dumbbell Press',
    'seated-cable-row': 'Seated Cable Row', 'dumbbell-shoulder-press': 'Dumbbell Shoulder Press',
    'reverse-pec-deck': 'Reverse Pec Deck', 'skull-crusher': 'Skull Crusher',
    'barbell-deadlift': 'Barbell Deadlift', 'front-squat': 'Front Squat', 'barbell-hip-thrust': 'Barbell Hip Thrust',
    'nordic-hamstring-curl': 'Nordic Hamstring Curl', 'seated-calf-raise': 'Seated Calf Raise',
    'pallof-press': 'Pallof Press',
  }

  const today = new Date()
  const start = new Date(today)
  start.setDate(start.getDate() - 364)
  let seedIndex = 0
  for (let offset = 0; offset <= 364; offset += 1) {
    const date = new Date(start)
    date.setDate(start.getDate() + offset)
    const dow = date.getDay()
    const plan = dayPlans[dow]
    const isStrength = plan?.kind === 'strength'
    const isRecovery = plan && plan.kind !== 'strength'
    if (!plan) continue
    const chance = isStrength ? 0.8 : 0.35
    const isCurrentWeek = offset > 358
    if (Math.random() > chance && !(isCurrentWeek && (dow === 1 || dow === 2 || dow === 4))) continue
    const dateKey = key(date)
    const sessionId = `seed_ses_${seedIndex++}`
    const loggedAt = new Date(date.getTime() + 9 * 3600 * 1000).toISOString()
    const logs = []
    let setCount = 0
    if (isStrength) {
      plan.pairs.forEach(([exerciseId, primary, secondary, pairLabel]) => {
        const sets = 3 + (Math.random() > 0.5 ? 1 : 0)
        for (let s = 1; s <= sets; s += 1) {
          const reps = 6 + Math.floor(Math.random() * 7)
          const weight = Math.round((20 + Math.random() * 55) / 2.5) * 2.5
          logs.push({
            id: `seed_set_${seedIndex}_${setCount}`, sessionId, date: dateKey, exerciseId,
            exerciseName: names[exerciseId] ?? exerciseId, pairId: `${plan.slug}-${pairLabel.toLowerCase()}`,
            pairLabel, setNumber: s, targetReps: reps, actualReps: reps, weightKg: weight, unit: 'reps',
            completedAt: loggedAt, primaryMuscles: [primary], secondaryMuscles: [secondary], isRecovery: false,
          })
          setCount += 1
        }
      })
    } else if (isRecovery) {
      const items = plan.kind === 'mobility'
        ? ['Cat–Cow', '90/90 Hip Switch', 'Thoracic Open Book', 'Couch Stretch', "World's Greatest Stretch"]
        : ['Zone-2 walk', 'Hip flow', 'Hydration', 'Downshift breath', 'Morning light']
      items.forEach((title, index) => {
        logs.push({
          id: `seed_set_${seedIndex}_${setCount}`, sessionId, date: dateKey, exerciseId: `recovery-${plan.slug}-${index}`,
          exerciseName: title, pairId: `recovery-${plan.slug}`, pairLabel: plan.kind === 'mobility' ? 'M' : 'R',
          setNumber: index + 1, targetReps: 1, actualReps: 1, weightKg: 0, unit: 'seconds',
          completedAt: loggedAt, primaryMuscles: [], secondaryMuscles: [], isRecovery: true,
        })
        setCount += 1
      })
    }
    const volume = logs.reduce((sum, log) => sum + log.actualReps * log.weightKg, 0)
    const session = {
      id: sessionId, date: dateKey, dayId: plan.id, dayTitle: plan.title, daySlug: plan.slug, kind: plan.kind,
      status: 'completed', startedAt: loggedAt, completedAt: loggedAt,
      durationSec: isStrength ? Math.round(2800 + Math.random() * 1600) : 1200,
      cursor: { pairIndex: 0, exerciseIndex: 0, setNumber: 1 },
      totalSets: setCount, totalReps: setCount, totalVolumeKg: Math.round(volume * 10) / 10,
      notes: Math.random() > 0.75 ? 'Felt strong. Keep the pair transitions tight.' : undefined,
      feeling: Math.random() > 0.6 ? 4 : 3,
    }
    sessionsStore.put(session)
    logs.forEach((log) => logsStore.put(log))
  }
  await new Promise((resolve) => {
    tx.oncomplete = resolve
    tx.onerror = () => resolve()
  })
})

// Dexie's live queries cannot observe raw IndexedDB writes, so remount the app.
await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(600)

await page.goto('http://localhost:5173/#/progress', { waitUntil: 'networkidle' })
await page.waitForTimeout(3500)
await page.screenshot({ path: `${OUT}\\13-progress-desktop.png`, fullPage: true })

await page.goto('http://localhost:5173/#/library', { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)
await page.screenshot({ path: `${OUT}\\14-library-desktop.png`, fullPage: true })

await page.goto('http://localhost:5173/#/library/barbell-bench-press', { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)
await page.screenshot({ path: `${OUT}\\15-exercise-detail.png`, fullPage: true })

const mobile = await context.newPage()
await mobile.setViewportSize({ width: 390, height: 844 })
await mobile.goto('http://localhost:5173/#/progress', { waitUntil: 'networkidle' })
await mobile.waitForTimeout(3000)
await mobile.screenshot({ path: `${OUT}\\16-progress-mobile.png`, fullPage: true })

await mobile.goto('http://localhost:5173/#/library', { waitUntil: 'networkidle' })
await mobile.waitForTimeout(1500)
await mobile.screenshot({ path: `${OUT}\\17-library-mobile.png`, fullPage: true })

await page.goto('http://localhost:5173/#/settings', { waitUntil: 'networkidle' })
await page.waitForTimeout(1200)
await page.screenshot({ path: `${OUT}\\18-settings-desktop.png`, fullPage: true })

await mobile.goto('http://localhost:5173/#/settings', { waitUntil: 'networkidle' })
await mobile.waitForTimeout(1200)
await mobile.screenshot({ path: `${OUT}\\19-settings-mobile.png`, fullPage: true })

console.log('ERRORS', JSON.stringify(errors, null, 2))
await browser.close()
