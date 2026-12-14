# Forma

A local-first workout tracker for a five-day antagonist paired-set split. Everything lives in IndexedDB on the device: no account, no server, no analytics. Installable as a PWA and fully usable offline.

## Stack

- Vite + React 19 + TypeScript
- Tailwind CSS v4 with a custom dark design system
- Dexie (IndexedDB) for sessions, set logs, exercises, and settings
- Zustand for the global rest timer and toasts
- React Three Fiber + drei for the procedural low-poly body map
- Zod for backup validation
- vite-plugin-pwa (Workbox) for offline caching and install
- Vitest for domain tests, Playwright for end-to-end and visual checks

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build
npm run preview    # serve dist/ (needed to test the service worker)
npm test           # 49 domain tests
npm run typecheck
npm run icons      # regenerate PWA icons from public/favicon.svg
```

> On Windows, the scripts call the Vite/TypeScript binaries through `node` directly because an `&` in the project path breaks npm's `.bin` shim.

## The program

The seeded cycle is a static config in `src/features/workout/data/program.ts`:

| Day | Session | Kind |
| --- | --- | --- |
| Mon | Upper A | strength |
| Tue | Lower A | strength |
| Wed | Active Rest | recovery |
| Thu | Upper B | strength |
| Fri | Lower B | strength |
| Sat | Full Rest | rest |
| Sun | Mobility | mobility |

Strength days are built from antagonist pairs (A1/A2, B1/B2, …). A short transition follows A1, and the long pair rest follows A2 — rest is derived from the sequence, not hard-coded in the UI (`src/features/workout/domain/session.ts`).

## Features

- **Focus player** — one tap logs a set; actual reps and load are adjustable inline. The session cursor, totals, and every completed set survive reloads.
- **Stackable rest timer** — wall-clock `endAt` in a persisted store, so background throttling cannot drift it. `+30s` extends without restarting.
- **Session feedback** — synthesized Web Audio cues (no audio assets), haptics, and a Screen Wake Lock while training.
- **Progress** — 52-week consistency matrix shaded by daily set count, streaks, 28-day consistency, volume, muscle balance, and a live 3D body map (emerald agonists, cyan synergists, drag to rotate).
- **Exercise library** — searchable/filterable catalogue with cues, instructions, anatomy, and per-movement history.
- **Settings** — display name, load unit, sound/haptics/wake lock, auto-start rest, default rest, install status, and JSON backup.
- **Backup & restore** — export writes a versioned JSON file; restore validates every record with Zod, checks referential integrity, and replaces local data in a single transaction.

## Project layout

```
src/
  db/                Dexie schema, seed, repositories
  features/
    3d-viewer/       procedural mannequin, canvas, body map card
    exercises/       library pages + seeded movement data
    heatmap/         heatmap domain, component, progress page
    settings/        preferences, install, backup/restore
    workout/         program, session domain, pages, player, timer
  shared/
    components/      design-system primitives and app shell
    hooks/           settings, wake lock, install prompt, live data
    lib/             dates, audio, backup schema, utilities
    store/           toast store
scripts/             icon generation, Playwright QA flows
```

## QA scripts

The Playwright scripts expect the dev server on `http://localhost:5173` and Chrome installed at the default Windows path.

```bash
node scripts/visual-check.mjs     # dashboard, program, day, session, rest overlay
node scripts/visual-phase3.mjs    # seeded heatmap, library, 3D, settings screens
node scripts/e2e-session.mjs      # full Upper A session, rest stacking, save
node scripts/e2e-units.mjs        # pound entry/display round-trip through storage
node scripts/e2e-phase4.mjs       # preferences, export, rejected import, reset, restore
node scripts/e2e-offline.mjs      # manifest, service worker, offline reload (preview build)
```

Screenshots and the exported backup fixture are written to `%TEMP%\opencode\forma-shots`.

## Notes

- Routing uses `HashRouter` so the static build works from any path while offline.
- The 3D viewer is lazy-loaded to keep Three.js out of the initial bundle, and is drawn procedurally — there are no model files to fetch.
- Updates are user-initiated: a waiting service worker surfaces a refresh banner rather than reloading mid-session.
- IndexedDB is the source of truth. Clearing site data removes the log, so export a backup first.
