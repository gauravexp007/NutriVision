import { useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Landing from './pages/Landing.jsx'
import AuthScreen from './components/AuthScreen.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Scanner from './pages/Scanner.jsx'
import Results from './pages/Results.jsx'
import HistoryPage from './pages/History.jsx'
import FoodLibrary from './pages/FoodLibrary.jsx'
import MealConfirm from './pages/MealConfirm.jsx'
import Analytics from './pages/Analytics.jsx'
import SettingsPage from './pages/Settings.jsx'
import { useAuth } from './store/AuthContext.jsx'
import { cx } from './lib/utils.js'

export default function App() {
  const { user } = useAuth()
  // Signed-out visitors land on the front page and open the sign-in form from
  // there, so the marketing page stays the first thing anyone sees. Once they
  // are signed in the front page is gone and every route is the app itself.
  // The sign-in screen opens over the front page, revealed as a circle that
  // grows from the button that was pressed.
  const [authOrigin, setAuthOrigin] = useState(null)

  const openAuth = (event) => {
    const hasPoint = typeof event?.clientX === 'number' && typeof event?.clientY === 'number'
    setAuthOrigin(
      hasPoint
        ? { x: event.clientX, y: event.clientY }
        : { x: window.innerWidth / 2, y: window.innerHeight / 2 },
    )
  }

  if (!user) {
    return (
      <>
        <div
          className={cx(
            'origin-center transition-transform duration-700 ease-out',
            authOrigin ? 'scale-[0.985]' : '',
          )}
        >
          <Landing onSignIn={openAuth} />
        </div>
        {authOrigin ? (
          <AuthScreen origin={authOrigin} onClosed={() => setAuthOrigin(null)} />
        ) : null}
      </>
    )
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/scan" element={<Scanner />} />
        <Route path="/confirm" element={<MealConfirm />} />
        <Route path="/results" element={<Results />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/library" element={<FoodLibrary />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}
