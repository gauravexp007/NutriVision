import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useLenis } from 'lenis/react'
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Camera,
  History,
  LayoutDashboard,
  Leaf,
  LogOut,
  Settings,
  Sparkles,
} from 'lucide-react'
import { ScrollTrigger, usePageMotion } from '../lib/animate.js'
import AuroraField from './AuroraField.jsx'
import { cx } from '../lib/utils.js'
import { useApp } from '../store/AppContext.jsx'
import { useAuth } from '../store/AuthContext.jsx'
import { ConfirmDialog } from './ui.jsx'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/scan', label: 'Food scanner', icon: Camera },
  { to: '/library', label: 'Food library', icon: BookOpen },
  { to: '/history', label: 'Meal history', icon: History },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Profile & goals', icon: Settings },
]

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 focus-ring rounded-lg">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-lime">
        <Leaf size={18} strokeWidth={2.2} />
      </span>
      <span className="leading-tight">
        <span className="block font-display text-[16.5px] font-extrabold tracking-tight text-ink">NutriVision</span>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
          Food intelligence
        </span>
      </span>
    </Link>
  )
}

export default function Layout({ children }) {
  const { profile } = useApp()
  const { user, signOutUser } = useAuth()
  const location = useLocation()
  const lenis = useLenis()
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const pageRef = useRef(null)
  usePageMotion(pageRef, [location.pathname])

  // The scanner's two models are large downloads, and before they arrived only
  // when the scanner was opened the first scan waited on all of them. Loading
  // them while the user is still on any other page moves that wait out of the
  // scan; the idle callback keeps it away from the first paint.
  useEffect(() => {
    let timer = null
    const start = () => {
      import('../lib/detection.js')
        .then((mod) => mod.loadDetectionModels())
        .catch(() => {})
      import('../lib/moderation.js')
        .then((mod) => mod.loadModerationModel())
        .catch(() => {})
    }
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(start, { timeout: 2500 })
      return () => window.cancelIdleCallback?.(id)
    }
    timer = setTimeout(start, 1200)
    return () => clearTimeout(timer)
  }, [])

  // Lenis drives the document scroll itself, so GSAP's ScrollTrigger needs a
  // nudge on every frame it moves or scroll animations lag behind by a frame.
  useEffect(() => {
    if (!lenis) return undefined
    const sync = () => ScrollTrigger.update()
    lenis.on('scroll', sync)
    return () => lenis.off('scroll', sync)
  }, [lenis])

  // Each route starts at the top, jumping rather than animating so the new
  // page doesn't slide in from halfway down.
  useEffect(() => {
    lenis?.scrollTo(0, { immediate: true })
  }, [location.pathname, lenis])
  const displayName =
    profile.name ||
    user?.displayName ||
    (user?.email ? user.email.split('@')[0] : 'Your profile')
  const initial = displayName.trim().charAt(0).toUpperCase()
  const today = useMemo(
    () => new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }),
    [],
  )

  return (
    <div className="min-h-screen overflow-x-clip bg-cream">
      {/* The same drifting colour wash as the front page, behind every page in
          the app. Content sits above it, and cards stay opaque on top. */}
      <AuroraField fixed />

      {/* A soft colour wash behind the floating sidebar, so the curved panel
          reads as sitting above the page instead of being cut into its edge. */}
      <div
        aria-hidden="true"
        className="sidebar-wash pointer-events-none fixed bottom-0 left-0 top-0 z-0 hidden w-[360px] bg-[radial-gradient(115%_75%_at_0%_18%,rgba(178,226,105,0.34),rgba(252,250,245,0)_72%)] lg:block"
      />

      {/* Desktop sidebar */}
      <aside className="fixed bottom-4 left-4 top-4 z-30 hidden w-[268px] flex-col overflow-y-auto rounded-[30px] border border-line/70 bg-gradient-to-b from-[#FCFAF5] via-[#F8F6EC] to-[#ECF2E2] px-5 py-6 shadow-[0_26px_60px_-32px_rgba(20,40,28,0.4)] lg:flex">
        <Logo />

        <nav className="mt-8 flex flex-1 flex-col gap-1">
          <p className="label mb-2 px-3 text-[12px]">Workspace</p>
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cx(
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14.5px] font-semibold transition-colors',
                  isActive
                    ? 'bg-white text-forest shadow-card ring-1 ring-line'
                    : 'text-muted hover:bg-white/70 hover:text-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={18} strokeWidth={isActive ? 2.2 : 1.9} />
                  <span>{label}</span>
                  {isActive ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-lime" /> : null}
                </>
              )}
            </NavLink>
          ))}

          <Link
            to="/scan"
            className="mt-6 flex items-center gap-3 rounded-2xl bg-forest px-4 py-3.5 text-cream transition hover:bg-[#0f4224] focus-ring"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-lime/20 text-lime">
              <Sparkles size={17} />
            </span>
            <span className="text-[14px] font-bold leading-tight">
              Scan a meal
              <span className="block text-[12px] font-medium text-cream/60">Camera or upload</span>
            </span>
          </Link>
        </nav>

        <div className="rounded-xl border border-line bg-white/70 px-3 py-3">
          <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink">
            <CalendarDays size={13} className="text-moss" /> {today}
          </p>
          <p className="mt-1 text-[12px] leading-relaxed text-muted">
            Portions are estimates. Always review before saving.
          </p>
        </div>

        <div className="mt-4 flex items-center gap-1">
          <Link
            to="/settings"
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-2 transition hover:bg-white/70 focus-ring"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand text-[13px] font-bold text-forest">
              {initial}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[13.5px] font-bold text-ink">{displayName}</span>
              <span className="block truncate text-[12px] text-muted">{user?.email || 'Personal targets'}</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setConfirmSignOut(true)}
            aria-label="Sign out"
            title="Sign out"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-white/80 hover:text-ink focus-ring"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-cream/95 px-4 py-3 backdrop-blur lg:hidden">
        <Logo />
        <Link
          to="/settings"
          aria-label="Open profile and goals"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-sand text-[12px] font-bold text-forest focus-ring"
        >
          {initial}
        </Link>
      </header>

      <main className="relative z-10 lg:pl-[300px]">
        <div className="mx-auto w-full max-w-[1180px] px-4 pb-28 pt-5 sm:px-6 lg:px-10 lg:pb-16 lg:pt-9">
          <div key={location.pathname} ref={pageRef}>
            {children}
          </div>
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-[#FCFAF5]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-stretch justify-between px-2">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cx(
                  'flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-semibold transition-colors',
                  isActive ? 'text-forest' : 'text-muted',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cx(
                      'flex h-8 w-10 items-center justify-center rounded-lg transition-colors',
                      isActive ? 'bg-limeSoft' : '',
                    )}
                  >
                    <Icon size={18} strokeWidth={isActive ? 2.3 : 1.8} />
                  </span>
                  <span>{label.split(' ')[0]}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <ConfirmDialog
        open={confirmSignOut}
        title="Sign out of NutriVision?"
        message="Your saved meals and targets stay on this device and come back when you sign in again."
        confirmLabel="Sign out"
        danger={false}
        onCancel={() => setConfirmSignOut(false)}
        onConfirm={() => {
          setConfirmSignOut(false)
          signOutUser()
        }}
      />
    </div>
  )
}
