import { useRef, useState } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, CandlestickChart, Check, Eye, EyeOff, Leaf, Lock, Mail, User } from 'lucide-react'
import AuthDishPlates from '../components/AuthDishPlates.jsx'
import CursorAura from '../components/CursorAura.jsx'
import { Button, LiftLabel } from '../components/ui.jsx'
import { useAuth } from '../store/AuthContext.jsx'
import { cx } from '../lib/utils.js'

export function AuthLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream">
      <div className="flex flex-col items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest text-lime">
          <Leaf size={20} strokeWidth={2.2} />
        </span>
        <p className="text-[12.5px] font-semibold text-muted">Opening NutriVision…</p>
      </div>
    </div>
  )
}

function GoogleMark() {
  return (
    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[12px] font-extrabold text-[#4285F4] ring-1 ring-line">
      G
    </span>
  )
}

export default function AuthPage({ onBack }) {
  const { signIn, signUp, signInWithGoogle, resetPassword, authErrorMessage } = useAuth()
  const asideRef = useRef(null)
  const [mode, setMode] = useState('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const isSignup = mode === 'signup'

  // The brand photo drifts against the pointer, so the panel feels like a
  // window rather than a flat colour block.
  const drift = (event) => {
    const el = asideRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const nx = (event.clientX - rect.left) / rect.width - 0.5
    const ny = (event.clientY - rect.top) / rect.height - 0.5
    el.style.setProperty('--px', `${nx * -20}px`)
    el.style.setProperty('--py', `${ny * -20}px`)
  }

  const driftEnd = () => {
    const el = asideRef.current
    if (!el) return
    el.style.setProperty('--px', '0px')
    el.style.setProperty('--py', '0px')
  }

  const switchMode = (next) => {
    setMode(next)
    setError('')
    setNotice('')
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')

    if (!email.trim()) {
      setError('Enter your email address.')
      return
    }
    if (!password) {
      setError('Enter your password.')
      return
    }
    if (isSignup && password.length < 6) {
      setError('Choose a password with at least 6 characters.')
      return
    }

    setBusy(true)
    try {
      if (isSignup) await signUp(email, password, name)
      else await signIn(email, password)
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const google = async () => {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await signInWithGoogle()
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const forgot = async () => {
    setError('')
    setNotice('')
    if (!email.trim()) {
      setError('Type your email address first, then choose “Forgot password”.')
      return
    }
    setBusy(true)
    try {
      await resetPassword(email)
      setNotice('Password reset email sent. Check your inbox.')
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[1.02fr_1fr]">
      {/* Brand panel (desktop only) */}
      <aside
        ref={asideRef}
        onMouseMove={drift}
        onMouseLeave={driftEnd}
        className="relative hidden overflow-hidden bg-forest lg:flex lg:flex-col lg:justify-between lg:p-12"
      >
        <img
          src="/images/hero.jpg"
          alt=""
          aria-hidden="true"
          style={{
            transform: 'translate3d(var(--px, 0px), var(--py, 0px), 0) scale(1.1)',
            transition: 'transform 600ms ease-out',
          }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <CursorAura className="absolute inset-0" />
        <AuthDishPlates />
        <div className="relative">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-lime text-forest ring-1 ring-cream/30">
              <Leaf size={18} strokeWidth={2} />
            </span>
            <span className="leading-none">
              <span className="block font-luxe text-[26px] font-semibold leading-none tracking-[0.01em] text-cream">
                NutriVision
              </span>
              <span className="mt-1.5 block text-[9px] font-semibold uppercase tracking-[0.3em] text-giltSoft/80">
                Food intelligence
              </span>
            </span>
          </div>
        </div>

        <div className="relative max-w-md">
          <h1 className="luxe-title text-[40px] leading-[1.02] text-cream">
            Know what&rsquo;s on your <em className="on-forest">plate.</em>
          </h1>
          <p className="mt-3 font-luxe text-[18px] font-medium leading-[1.5] text-cream/70">
            Point your camera at a meal, review the recognised foods and portions, and keep a daily record
            of the numbers that matter to you.
          </p>
          <ul className="mt-7 space-y-2.5">
            {[
              'Food detection that runs on your device',
              'Portions you can correct in one tap',
              'Your targets, not generic recommendations',
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5 text-[12.5px] text-cream/80">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-lime/20 text-lime">
                  <Check size={11} strokeWidth={3} />
                </span>
                {line}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative flex items-center gap-2 text-[11px] text-cream/50">
          <CandlestickChart size={13} />
          Estimates only — not a medical device.
        </p>
      </aside>

      {/* Form panel */}
      <main className="relative flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <CursorAura className="absolute inset-0" />
        <div className="relative w-full max-w-[400px]">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="mb-6 inline-flex items-center gap-1.5 rounded-lg text-[12px] font-semibold text-muted transition hover:text-ink focus-ring"
            >
              <ArrowLeft size={14} /> Back to the front page
            </button>
          ) : null}
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest text-lime ring-1 ring-gilt/40">
              <Leaf size={18} strokeWidth={2} />
            </span>
            <span className="leading-none">
              <span className="block font-luxe text-[24px] font-semibold leading-none tracking-[0.01em] text-ink">
                NutriVision
              </span>
              <span className="mt-1.5 block text-[9px] font-semibold uppercase tracking-[0.3em] text-gilt">
                Food intelligence
              </span>
            </span>
          </div>

          <h2 className="luxe-title text-[34px] leading-[1.05] text-ink">
            {isSignup ? (
              <>
                Create your <em>account</em>
              </>
            ) : (
              <>
                Welcome <em>back</em>
              </>
            )}
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            {isSignup
              ? 'Your meals, targets and history stay attached to this account on this device.'
              : 'Sign in to open your meals, targets and history.'}
          </p>

          <div className="mt-6 flex rounded-xl bg-sand p-1">
            {[
              { key: 'signin', label: 'Sign in' },
              { key: 'signup', label: 'Create account' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => switchMode(tab.key)}
                className={cx(
                  'flex-1 rounded-lg px-3 py-2 text-[12.5px] font-semibold transition',
                  mode === tab.key ? 'bg-white text-forest shadow-sm' : 'text-muted hover:text-ink',
                )}
              >
                <LiftLabel>{tab.label}</LiftLabel>
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-5 space-y-3.5" noValidate>
            {isSignup ? (
              <div>
                <label htmlFor="auth-name" className="label mb-1.5 block">
                  Name <span className="font-medium normal-case tracking-normal text-muted/70">(optional)</span>
                </label>
                <div className="relative">
                  <User size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    id="auth-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    placeholder="Your name"
                    className="field pl-10"
                  />
                </div>
              </div>
            ) : null}

            <div>
              <label htmlFor="auth-email" className="label mb-1.5 block">
                Email
              </label>
              <div className="relative">
                <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  className="field pl-10"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-baseline justify-between">
                <label htmlFor="auth-password" className="label block">
                  Password
                </label>
                {!isSignup ? (
                  <button
                    type="button"
                    onClick={forgot}
                    disabled={busy}
                    className="text-[11px] font-semibold text-moss transition hover:text-forest disabled:opacity-50"
                  >
                    Forgot password?
                  </button>
                ) : null}
              </div>
              <div className="relative">
                <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  placeholder={isSignup ? 'At least 6 characters' : 'Your password'}
                  className="field pl-10 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted transition hover:bg-sand hover:text-ink focus-ring"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {error ? (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#E7C7C1] bg-[#FCF1EF] px-3 py-2.5 text-[12px] leading-relaxed text-[#A33A2B]"
              >
                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                {error}
              </p>
            ) : null}

            {notice ? (
              <p
                role="status"
                className="flex items-start gap-2 rounded-xl border border-line bg-limeSoft/60 px-3 py-2.5 text-[12px] leading-relaxed text-forest"
              >
                <Check size={14} className="mt-0.5 shrink-0" />
                {notice}
              </p>
            ) : null}

            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              <LiftLabel>{busy ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}</LiftLabel>
              {busy ? null : <ArrowRight size={16} />}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-gilt/30" />
            <span className="text-[9.5px] font-semibold uppercase tracking-[0.3em] text-gilt">or</span>
            <span className="h-px flex-1 bg-gilt/30" />
          </div>

          <button
            type="button"
            onClick={google}
            disabled={busy}
            className="flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-line bg-white text-[14px] font-semibold text-ink transition hover:border-moss/40 hover:bg-sand/50 disabled:cursor-not-allowed disabled:opacity-50 focus-ring"
          >
            <GoogleMark />
            <LiftLabel>Continue with Google</LiftLabel>
          </button>

          <p className="mt-6 text-center text-[11px] leading-relaxed text-muted">
            Your meals and targets are saved to your Firebase account, with a copy kept in this browser so the
            app keeps working offline. NutriVision is not a medical device and does not provide medical advice.
          </p>
        </div>
      </main>
    </div>
  )
}
