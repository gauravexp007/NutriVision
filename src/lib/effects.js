import { useEffect, useRef } from 'react'
import { gsap, prefersReducedMotion } from './animate.js'

/**
 * Magnetic hover: the element leans a few pixels toward the pointer, then eases
 * back when the pointer leaves.
 *
 * The ui-ux-pro-max motion catalogue allows this on one or two focal controls
 * per screen only — apply it to the primary action, not to every button.
 *
 * The pull is clamped and scaled well below 1, so the element never leaves its
 * own hit box; `gsap.quickTo` reuses one tween per axis, which keeps a busy
 * pointer from creating garbage. Touch devices and reduced-motion users get a
 * completely static element.
 */
export function useMagnetic(strength = 0.28, max = 10) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (prefersReducedMotion()) return undefined
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return undefined

    const clamp = (value) => Math.max(-max, Math.min(max, value))
    const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' })

    const onMove = (event) => {
      const rect = el.getBoundingClientRect()
      xTo(clamp((event.clientX - rect.left - rect.width / 2) * strength))
      yTo(clamp((event.clientY - rect.top - rect.height / 2) * strength))
    }

    const onLeave = () => {
      gsap.to(el, {
        x: 0,
        y: 0,
        duration: 0.55,
        ease: 'elastic.out(1, 0.55)',
        overwrite: 'auto',
        onComplete: () => gsap.set(el, { clearProps: 'transform' }),
      })
    }

    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)

    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      gsap.killTweensOf(el)
      gsap.set(el, { clearProps: 'transform' })
    }
  }, [strength, max])

  return ref
}
