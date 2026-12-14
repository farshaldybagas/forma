import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource-variable/manrope'
import '@fontsource-variable/outfit'
import './index.css'
import { App } from './App'
import { initializeDatabase } from './db/database'
import { loadSettings } from './shared/hooks/useSettings'

async function bootstrap() {
  const root = ReactDOM.createRoot(document.getElementById('root')!)
  try {
    await initializeDatabase()
    await loadSettings()
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    )
  } catch (error) {
    console.error('Forma failed to start', error)
    root.render(
      <div className="grid min-h-dvh place-items-center bg-void p-6 text-center">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400">Forma</p>
          <h1 className="mt-3 font-display text-2xl font-semibold text-chalk">Local storage is unavailable</h1>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
            Forma needs IndexedDB to keep your training log on this device. Try disabling private browsing or allowing
            site data.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-emerald-950"
          >
            Try again
          </button>
        </div>
      </div>,
    )
  }
}

void bootstrap()
