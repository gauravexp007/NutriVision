import { useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Landing from './pages/Landing.jsx'
import AuthPage from './pages/Auth.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Scanner from './pages/Scanner.jsx'
import Results from './pages/Results.jsx'
import HistoryPage from './pages/History.jsx'
import FoodLibrary from './pages/FoodLibrary.jsx'
import MealConfirm from './pages/MealConfirm.jsx'
import Analytics from './pages/Analytics.jsx'
import SettingsPage from './pages/Settings.jsx'
import { useAuth } from './store/AuthContext.jsx'

export default function App() {
  const { user } = useAuth()
  // Signed-out visitors land on the front page and open the sign-in form from
  // there, so the marketing page stays the first thing anyone sees. Once they
  // are signed in the front page is gone and every route is the app itself.
  const [authOpen, setAuthOpen] = useState(false)

  if (!user) {
    if (authOpen) return <AuthPage onBack={() => setAuthOpen(false)} />
    return <Landing onSignIn={() => setAuthOpen(true)} />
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
