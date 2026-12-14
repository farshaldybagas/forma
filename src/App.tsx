import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { AppShell } from '@/shared/components/AppShell'
import { ToastViewport } from '@/shared/components/ToastViewport'
import { UpdatePrompt } from '@/shared/components/UpdatePrompt'
import { RestTimerEngine } from '@/features/workout/components/RestTimerEngine'
import { DashboardPage } from '@/features/workout/pages/DashboardPage'
import { ProgramPage } from '@/features/workout/pages/ProgramPage'
import { ProgressPage } from '@/features/heatmap/pages/ProgressPage'
import { ExercisesPage } from '@/features/exercises/pages/ExercisesPage'
import { ExerciseDetailPage } from '@/features/exercises/pages/ExerciseDetailPage'
import { SettingsPage } from '@/features/settings/pages/SettingsPage'
import { DayPage } from '@/features/workout/pages/DayPage'
import { SessionPage } from '@/features/workout/pages/SessionPage'
import { SummaryPage } from '@/features/workout/pages/SummaryPage'

function ScrollToTop() {
  const location = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [location.pathname])
  return null
}

export function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <ToastViewport />
      <UpdatePrompt />
      <RestTimerEngine />
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="program" element={<ProgramPage />} />
          <Route path="progress" element={<ProgressPage />} />
          <Route path="library" element={<ExercisesPage />} />
          <Route path="library/:exerciseId" element={<ExerciseDetailPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="day/:slug" element={<DayPage />} />
        </Route>
        <Route path="workout/:sessionId" element={<SessionPage />} />
        <Route path="workout/:sessionId/summary" element={<SummaryPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
