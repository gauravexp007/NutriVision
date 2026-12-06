import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../lib/animate.js'

/**
 * The soft, slowly moving colour wash that sits behind the page.
 *
 * Five pale radial gradients drift on their own timings so the movement never
 * lines up, which reads as a continuous flow rather than a loop. On top of that
 * the wash answers to the page: scrolling slides the layers past each other, the
 * pointer pulls them a little, and a click or a fast scroll adds a short swell
 * that settles back down. Every one of those values is eased into rather than
 * set directly, so the colour flows instead of snapping.
 *
 * Nothing here is interactive or announced: the layer is decorative, sits under
 * the content and is hidden from assistive technology.
 *
 * `fixed` keeps the wash in place while the page scrolls, so it behaves like a
 * backdrop in the room rather than part of the document.
 */
export default function AuroraField({ fixed = false }) {
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || prefersReducedMotion()) return undefined

    const blobs = Array.from(root.querySelectorAll('[data-aurora-depth]')).map((el) => ({
      el,
      depth: Number(el.dataset.auroraDepth) || 1,
      x: 0,
      y: 0,
    }))

    // Pointer position, normalised to -1…1 from the middle of the window.
    let pointerX = 0
    let pointerY = 0
    // Raw scroll and its eased twin; the gap between them is the flow.
    let scroll = window.scrollY
    let smoothScroll = scroll
    // Spare energy from a click or a flick of the wheel, 0…1, always decaying.
    let energy = 0
    let last = performance.now()
    let raf = 0

    const onPointerMove = (event) => {
      if (event.pointerType === 'touch') return
      pointerX = (event.clientX / window.innerWidth) * 2 - 1
      pointerY = (event.clientY / window.innerHeight) * 2 - 1
    }
    const onPointerLeave = () => {
      pointerX = 0
      pointerY = 0
    }
    const onScroll = () => {
      const next = window.scrollY
      // A long scroll is a bigger push than a small one, but never a jolt.
      energy = Math.min(1, energy + Math.min(Math.abs(next - scroll), 260) / 900)
      scroll = next
    }
    const onActivity = () => {
      energy = Math.min(1, energy + 0.5)
    }

    const tick = (now) => {
      const dt = Math.min(0.064, Math.max(0.001, (now - last) / 1000))
      last = now

      // Exponential approach = fast at first, slowing as it arrives, which is the
      // ease-out the eye reads as smooth. 0.42s to cross most of the distance.
      const ease = 1 - Math.exp(-dt / 0.42)
      smoothScroll += (scroll - smoothScroll) * ease
      energy *= Math.exp(-dt / 1.1)

      const progress = smoothScroll / Math.max(1, window.innerHeight)

      blobs.forEach((blob, index) => {
        const { depth } = blob
        const targetX = pointerX * 30 * depth + Math.sin(progress * 1.4 + index) * 12 * depth
        const targetY = pointerY * 22 * depth - progress * 52 * depth

        blob.x += (targetX - blob.x) * ease
        blob.y += (targetY - blob.y) * ease

        const swell = 1 + energy * 0.045 * depth
        blob.el.style.transform = `translate3d(${blob.x.toFixed(2)}px, ${blob.y.toFixed(2)}px, 0) scale(${swell.toFixed(4)})`
      })

      raf = window.requestAnimationFrame(tick)
    }

    raf = window.requestAnimationFrame(tick)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('pointerdown', onActivity, { passive: true })
    window.addEventListener('keydown', onActivity)
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('pointerdown', onActivity)
      window.removeEventListener('keydown', onActivity)
      window.removeEventListener('scroll', onScroll)
      blobs.forEach((blob) => {
        blob.el.style.transform = ''
      })
    }
  }, [])

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className={fixed ? 'aurora aurora--fixed' : 'aurora'}
    >
      <span className="aurora-blob aurora-blob--sage" data-aurora-depth="1.15" />
      <span className="aurora-blob aurora-blob--lime" data-aurora-depth="0.8" />
      <span className="aurora-blob aurora-blob--blush" data-aurora-depth="1.4" />
      <span className="aurora-blob aurora-blob--sand" data-aurora-depth="1" />
      <span className="aurora-blob aurora-blob--aqua" data-aurora-depth="1.7" />
    </div>
  )
}
