import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ReactLenis } from 'lenis/react'
import App from './App.jsx'
import { AuthProvider, useAuth } from './store/AuthContext.jsx'
import { AppProvider } from './store/AppContext.jsx'
import { AuthLoading } from './pages/Auth.jsx'
import 'lenis/dist/lenis.css'
import './index.css'
import './effects.css'
import './aurora.css'

// Smooth scrolling for the whole document. Lenis wraps native scroll, so
// position: sticky, anchor links and keyboard scrolling keep working, and it
// turns itself off when the visitor prefers reduced motion.
const LENIS_OPTIONS = {
  autoRaf: true,
  lerp: 0.1,
  wheelMultiplier: 0.9,
  anchors: true,
  stopInertiaOnNavigate: true,
}

function Root() {
  const { user, loading } = useAuth()

  if (loading) return <AuthLoading />

  // Keyed by account so switching accounts clears any in-memory meal state and
  // reloads that account's own storage.
  return (
    <AppProvider key={user?.uid || 'signed-out'} uid={user?.uid || null}>
      <App />
    </AppProvider>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ReactLenis root options={LENIS_OPTIONS}>
      <BrowserRouter>
        <AuthProvider>
          <Root />
        </AuthProvider>
      </BrowserRouter>
    </ReactLenis>
  </React.StrictMode>,
)
