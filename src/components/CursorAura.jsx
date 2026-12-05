import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../lib/animate.js'
import { cx } from '../lib/utils.js'

/**
 * A colour wash that follows the pointer.
 *
 * Two radial layers (a wide wash and a smaller, more saturated core) are
 * positioned by CSS variables updated each frame, so the glow eases after the
 * cursor instead of snapping to it. The hue never sits still: it drifts on its
 * own clock and is also offset by where the pointer is, so every move lands on
 * a different colour and the wash keeps turning colour while the pointer rests.
 *
 * The pointer is mapped inside the layer's own box, so the same component can
 * fill the window (`fixed`) or one panel of the sign-in screen (`absolute ...
 * inset-0`) and still land the glow under the cursor.
 *
 * Nothing here is interactive or announced — the layer is decorative and
 * ignores the pointer. With reduced motion enabled no loop is started and the
 * wash stays as one static gradient.
 */

const HUE_FROM = 98 // a leafy green to start on
const DRIFT = 16 // degrees of hue per second while idle
const FOLLOW = 5.5 // how quickly the wash catches the pointer

export function CursorAura({ className }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion()) return undefined

    const view = { x: 0.5, y: 0.38, tx: 0.5, ty: 0.38, drift: 0, last: 0 }

    const paint = () => {
      const hue = HUE_FROM + view.drift + view.tx * 150 + (1 - view.ty) * 70
      el.style.setProperty('--aura-x', view.x.toFixed(4))
      el.style.setProperty('--aura-y', view.y.toFixed(4))
      el.style.setProperty('--aura-hue', (hue % 360).toFixed(1))
    }
    paint()

    const onMove = (event) => {
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      view.tx = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
      view.ty = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))
    }

    let frame = 0
    const tick = (now) => {
      const dt = view.last ? Math.min((now - view.last) / 1000, 0.05) : 0.016
      view.last = now
      const ease = Math.min(1, dt * FOLLOW)
      view.x += (view.tx - view.x) * ease
      view.y += (view.ty - view.y) * ease
      view.drift = (view.drift + dt * DRIFT) % 360
      paint()
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    window.addEventListener('pointermove', onMove, { passive: true })

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cx('pointer-events-none overflow-hidden', className ?? 'fixed inset-0 z-0')}
    >
      <span className="cursor-aura__glow" />
      <span className="cursor-aura__core" />
    </div>
  )
}

export default CursorAura
