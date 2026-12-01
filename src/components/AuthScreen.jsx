import { useEffect, useRef } from 'react'
import AuthPage from '../pages/Auth.jsx'
import { gsap, prefersReducedMotion } from '../lib/animate.js'

/**
 * The sign-in screen opening over the front page.
 *
 * It is revealed as a circle growing out of the button that was pressed, so
 * the login form appears to expand from the spot you clicked instead of the
 * page simply swapping. The pieces inside it (brand panel lines, form rows)
 * then rise into place one after another, and closing runs the circle back in
 * before the front page is left alone again.
 */
export default function AuthScreen({ origin, onClosed }) {
  const rootRef = useRef(null)
  const closedRef = useRef(false)

  const point = () => ({
    x: origin?.x ?? window.innerWidth / 2,
    y: origin?.y ?? window.innerHeight / 2,
  })

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  useEffect(() => {
    const el = rootRef.current
    if (!el || prefersReducedMotion()) return undefined

    const { x, y } = point()
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { clipPath: `circle(0px at ${x}px ${y}px)` },
        { clipPath: `circle(${radius}px at ${x}px ${y}px)`, duration: 0.82, ease: 'expo.inOut' },
      )

      // The brand photo is left alone: it already has its own opacity and
      // pointer-drift transform, and a stagger would overwrite both.
      const items = el.querySelectorAll('main > div > *, aside > *:not(img)')
      gsap.fromTo(
        items,
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          ease: 'power3.out',
          stagger: 0.045,
          delay: 0.16,
          clearProps: 'transform',
        },
      )
    }, el)

    return () => ctx.revert()
  }, [origin])

  const close = () => {
    const el = rootRef.current
    if (!el || closedRef.current) return
    closedRef.current = true

    if (prefersReducedMotion()) {
      onClosed()
      return
    }

    const { x, y } = point()
    gsap.to(el, {
      clipPath: `circle(0px at ${x}px ${y}px)`,
      duration: 0.42,
      ease: 'expo.inOut',
      onComplete: onClosed,
    })
  }

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 overflow-y-auto bg-cream"
      style={{ willChange: 'clip-path' }}
    >
      <AuthPage onBack={close} />
    </div>
  )
}
