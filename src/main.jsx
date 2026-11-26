import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider, useAuth } from './store/AuthContext.jsx'
import { AppProvider } from './store/AppContext.jsx'
import { AuthLoading } from './pages/Auth.jsx'
import './index.css'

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
    <BrowserRouter>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
