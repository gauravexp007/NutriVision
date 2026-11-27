import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// GSAP powers the page motion in this app. Everything is opt-in through plain
// data attributes, so pages stay readable and any element that isn't tagged
// simply renders without animation.

let registered = false

export function setupMotion() {
  if (registered) return
  gsap.registerPlugin(ScrollTrigger)
  registered = true
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Animates one page's content in place.
 *
 * - the first block (the page heading row) eases in immediately, so a route
 *   change feels like the page settled rather than appeared;
 * - every following block reveals its cards with a small stagger as it scrolls
 *   into view, once;
 * - `[data-parallax="n"]` images drift n% as they cross the viewport, scaled up
 *   slightly so the movement never exposes an edge;
 * - `[data-count-to="123"]` numbers count up from zero the first time they are
 *   seen.
 *
 * Returns a cleanup function that reverts every tween and trigger it created.
 */
export function animatePage(scope) {
  setupMotion()

  const ctx = gsap.context(() => {
    // Pages render one wrapper element (usually a `space-y-*` column), so step
    // inside it and treat its sections as the blocks to reveal.
    let blocks = Array.from(scope.children)
    if (blocks.length === 1 && blocks[0].children.length > 1) {
      blocks = Array.from(blocks[0].children)
    }
    const [first, ...rest] = blocks

    if (first) {
      const targets = Array.from(first.children)
      gsap.from(targets.length ? targets : [first], {
        y: 16,
        opacity: 0,
        duration: 0.5,
        ease: 'power3.out',
        stagger: 0.07,
        clearProps: 'transform,opacity',
      })
    }

    rest.forEach((block) => {
      const cards = block.classList.contains('card')
        ? [block]
        : gsap.utils.toArray(block.querySelectorAll('.card'))
      const targets = cards.length ? cards : [block]
      gsap.from(targets, {
        y: 26,
        opacity: 0,
        duration: 0.6,
        ease: 'power3.out',
        stagger: 0.07,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: block,
          start: 'top 92%',
          once: true,
        },
      })
    })

    gsap.utils.toArray(scope.querySelectorAll('[data-parallax]')).forEach((el) => {
      const amount = Number(el.dataset.parallax) || 4
      gsap.fromTo(
        el,
        { yPercent: -amount, scale: 1.14 },
        {
          yPercent: amount,
          scale: 1.14,
          ease: 'none',
          scrollTrigger: {
            trigger: el.closest('.card') || el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.5,
          },
        },
      )
    })

    gsap.utils.toArray(scope.querySelectorAll('[data-count-to]')).forEach((el) => {
      const target = Number(el.dataset.countTo)
      if (!Number.isFinite(target)) return
      const proxy = { value: 0 }
      const write = (v) => {
        el.textContent = String(Math.round(v))
      }
      write(0)
      gsap.to(proxy, {
        value: target,
        duration: 1.1,
        ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 96%', once: true },
        onUpdate: () => write(proxy.value),
        onComplete: () => write(target),
      })
    })
  }, scope)

  return () => ctx.revert()
}

/**
 * Runs `animatePage` on a container ref. Pass the values the page depends on
 * (usually the route pathname) in `deps` so the motion replays on navigation.
 */
export function usePageMotion(ref, deps = []) {
  useLayoutEffect(() => {
    const scope = ref.current
    if (!scope || prefersReducedMotion()) return undefined

    const cleanup = animatePage(scope)
    // Layout often changes after mount (fonts, images, async meal data), so give
    // the triggers one more measurement once things have settled.
    const timer = window.setTimeout(() => ScrollTrigger.refresh(), 350)

    return () => {
      window.clearTimeout(timer)
      cleanup()
    }
  }, deps)
}

export { gsap, ScrollTrigger }
