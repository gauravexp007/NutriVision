import { useEffect, useMemo, useRef } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Leaf,
  ShieldCheck,
} from 'lucide-react'
import AuroraField from '../components/AuroraField.jsx'
import CursorAura from '../components/CursorAura.jsx'
import { LiftLabel } from '../components/ui.jsx'
import { getFood } from '../data/foods.js'
import { gsap, prefersReducedMotion, setupMotion } from '../lib/animate.js'
import { cx } from '../lib/utils.js'

/**
 * The public front page.
 *
 * It is deliberately a single screen: the hero showcase, and nothing below
 * it. The only way onward is a button that opens the sign-in form, so a
 * signed-out visitor sees the showcase and then the app — no scrolling page
 * of marketing in between.
 *
 * The hero is a 3D scene: six photographic plates hang in space above the
 * headline and fly in from outside the viewport, each from its own side, then
 * settle into the arrangement and drift gently. GSAP owns three nested layers
 * per plate — `fly` runs the entrance, `tilt` follows the pointer, `float`
 * keeps the idle drift — so the three motions never write over each other.
 * The timeline is built on mount, so reloading the page (or opening it again)
 * replays the whole arrival.
 */

const HERO_PHOTOS = [
  {
    src: '/images/landing/salad.jpg',
    alt: 'A salad bowl with avocado and cherry tomatoes',
    food: 'caesar salad',
    // Position and size on wide screens.
    className: 'left-[2%] top-[6%] h-[132px] w-[132px] xl:h-[178px] xl:w-[178px]',
    mobile: 'absolute left-[-18px] top-[4%] h-[86px] w-[86px]',
    from: { x: -1.15, y: -0.2 },
    depth: 30,
  },
  {
    src: '/images/landing/pizza.jpg',
    alt: 'A whole margherita pizza',
    food: 'pizza',
    className: 'right-[1%] top-[2%] h-[158px] w-[158px] xl:h-[214px] xl:w-[214px]',
    mobile: 'absolute right-[-26px] top-[2%] h-[104px] w-[104px]',
    from: { x: 1.2, y: -0.35 },
    depth: 44,
  },
  {
    src: '/images/landing/salmon.jpg',
    alt: 'Grilled salmon with lemon and dill',
    food: 'salmon',
    className: 'left-[7%] bottom-[10%] h-[112px] w-[112px] xl:h-[152px] xl:w-[152px]',
    mobile: 'absolute left-[4%] bottom-[6%] h-[88px] w-[88px]',
    from: { x: -1.3, y: 0.55 },
    depth: 22,
  },
  {
    src: '/images/landing/samosa.jpg',
    alt: 'Samosas with mint chutney',
    food: 'samosa',
    className: 'right-[8%] bottom-[16%] h-[118px] w-[118px] xl:h-[162px] xl:w-[162px]',
    mobile: 'absolute right-[2%] bottom-[12%] h-[92px] w-[92px]',
    from: { x: 1.35, y: 0.5 },
    depth: 34,
  },
  {
    src: '/images/landing/mango.jpg',
    alt: 'Sliced mango with blueberries',
    food: 'mango',
    className: 'left-[24%] top-[-2%] h-[92px] w-[92px] xl:h-[120px] xl:w-[120px]',
    mobile: 'hidden',
    from: { x: -0.5, y: -0.9 },
    depth: 16,
  },
  {
    src: '/images/landing/pancakes.jpg',
    alt: 'A stack of pancakes with strawberries',
    food: 'pancakes',
    className: 'right-[23%] bottom-[2%] h-[104px] w-[104px] xl:h-[132px] xl:w-[132px]',
    mobile: 'hidden',
    from: { x: 0.6, y: 1 },
    depth: 18,
  },
]

function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest text-lime ring-1 ring-gilt/40">
        <Leaf size={15} strokeWidth={2} />
      </span>
      <span className="leading-none">
        <span className="block whitespace-nowrap font-luxe text-[22px] font-semibold leading-none tracking-[0.01em] text-ink">
          NutriVision
        </span>
        <span className="mt-1.5 block text-[9.5px] font-semibold uppercase tracking-[0.26em] text-gilt">
          Food intelligence
        </span>
      </span>
    </span>
  )
}

/**
 * One floating brand element, on two nested layers: the outer one swings on its
 * own slow loop, the inner one is pushed away from the cursor as it comes near
 * and eases back once it leaves. Keeping them apart means the repel never
 * writes over the swing or the other way round.
 */
function NavFloat({ children }) {
  return (
    <span data-nav-float className="inline-flex will-change-transform">
      <span data-nav-repel className="inline-flex will-change-transform">
        {children}
      </span>
    </span>
  )
}

export default function Landing({ onSignIn }) {
  const heroRef = useRef(null)
  const navRef = useRef(null)

  const heroFoods = useMemo(
    () =>
      HERO_PHOTOS.map((photo) => {
        const food = getFood(photo.food)
        return { ...photo, kcal: food ? food.per100.kcal : null, name: food ? food.name : '' }
      }),
    [],
  )

  useEffect(() => {
    setupMotion()
    const scope = heroRef.current
    if (!scope) return undefined

    const plates = Array.from(scope.querySelectorAll('[data-plate]'))
    const copy = Array.from(scope.querySelectorAll('[data-hero-copy]'))
    const floats = Array.from(scope.querySelectorAll('[data-float]'))

    if (prefersReducedMotion()) {
      gsap.set([...plates, ...copy], { clearProps: 'all', opacity: 1 })
      return undefined
    }

    const ctx = gsap.context(() => {
      // The plates start off-screen on the side they belong to and tumble in,
      // one after another, each with its own depth and spin.
      const timeline = gsap.timeline({ defaults: { ease: 'expo.out' } })

      timeline.fromTo(
        copy,
        { y: 34, opacity: 0 },
        { y: 0, opacity: 1, duration: 1, stagger: 0.09 },
        0.05,
      )

      plates.forEach((plate, index) => {
        const from = JSON.parse(plate.dataset.from || '{"x":0,"y":0}')
        timeline.fromTo(
          plate,
          {
            x: () => from.x * window.innerWidth,
            y: () => from.y * window.innerHeight,
            z: -900,
            rotationX: 55,
            rotationY: from.x > 0 ? -70 : 70,
            rotationZ: from.x > 0 ? 26 : -26,
            scale: 0.55,
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            z: 0,
            rotationX: 0,
            rotationY: 0,
            rotationZ: 0,
            scale: 1,
            opacity: 1,
            duration: 1.75,
            ease: 'expo.out',
          },
          0.25 + index * 0.11,
        )
      })

      // Idle drift, started once each plate has landed.
      floats.forEach((el, index) => {
        gsap.to(el, {
          y: index % 2 ? 11 : -13,
          rotationZ: index % 2 ? -1.6 : 1.6,
          duration: 4.6 + (index % 3) * 0.8,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          delay: 2 + index * 0.15,
        })
      })
    }, scope)

    // Pointer parallax: each plate turns a little, by an amount that follows
    // its depth, so the collage reads as a shallow 3D stage rather than a flat
    // picture.
    const tilts = Array.from(scope.querySelectorAll('[data-tilt]'))
    const setters = tilts.map((el) => ({
      x: gsap.quickTo(el, 'x', { duration: 0.7, ease: 'power3.out' }),
      y: gsap.quickTo(el, 'y', { duration: 0.7, ease: 'power3.out' }),
    }))

    const onMove = (event) => {
      const rect = scope.getBoundingClientRect()
      const nx = (event.clientX - rect.left) / rect.width - 0.5
      const ny = (event.clientY - rect.top) / rect.height - 0.5
      tilts.forEach((el, index) => {
        const depth = Number(el.dataset.depth) || 20
        setters[index].x(nx * depth)
        setters[index].y(ny * depth)
      })
    }

    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    if (canHover) window.addEventListener('pointermove', onMove)

    return () => {
      if (canHover) window.removeEventListener('pointermove', onMove)
      ctx.revert()
    }
  }, [])

  // The brand mark and button: each swings on its own slow loop, and is pushed
  // away from the cursor as it comes near — squared so the push fades in
  // gradually — then eases back to its resting spot once the cursor leaves.
  useEffect(() => {
    const scope = navRef.current
    if (!scope) return undefined
    setupMotion()

    const floats = Array.from(scope.querySelectorAll('[data-nav-float]'))
    if (!floats.length) return undefined

    if (prefersReducedMotion()) return undefined

    const ctx = gsap.context(() => {
      floats.forEach((el, index) => {
        const dir = index % 2 === 0 ? -1 : 1
        gsap.to(el, {
          y: -3.5,
          rotation: 1.5 * dir,
          transformOrigin: '50% 60%',
          duration: 2.6 + index * 0.3,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
          delay: index * 0.3,
        })
      })
    }, scope)

    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    if (!canHover) return () => ctx.revert()

    const RADIUS = 118
    const push = floats.map((el) => {
      const inner = el.querySelector('[data-nav-repel]')
      if (!inner) return null
      return {
        inner,
        x: gsap.quickTo(inner, 'x', { duration: 0.55, ease: 'power3.out' }),
        y: gsap.quickTo(inner, 'y', { duration: 0.55, ease: 'power3.out' }),
      }
    })

    let pointer = null
    let frame = 0

    const apply = () => {
      frame = 0
      if (!pointer) return
      floats.forEach((el, index) => {
        const setter = push[index]
        if (!setter) return
        const rect = el.getBoundingClientRect()
        const dx = rect.left + rect.width / 2 - pointer.x
        const dy = rect.top + rect.height / 2 - pointer.y
        const dist = Math.hypot(dx, dy)
        if (dist < RADIUS && dist > 0.5) {
          const strength = (1 - dist / RADIUS) ** 2
          setter.x((dx / dist) * strength * 26)
          setter.y((dy / dist) * strength * 16)
        } else {
          setter.x(0)
          setter.y(0)
        }
      })
    }

    const onMove = (event) => {
      pointer = { x: event.clientX, y: event.clientY }
      if (!frame) frame = requestAnimationFrame(apply)
    }

    const onLeave = () => {
      pointer = null
      push.forEach((setter) => {
        if (!setter) return
        setter.x(0)
        setter.y(0)
      })
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave)

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
      if (frame) cancelAnimationFrame(frame)
      ctx.revert()
    }
  }, [])

  // The plates are physical. Press one and it lifts; move and it follows the
  // cursor exactly; let go while still moving and it carries on with the throw,
  // slowing under friction, turning slightly into the direction of travel and
  // bouncing softly off the edges of the window. It then settles where it was
  // dropped and picks its own gentle float back up, so grabbing and releasing
  // eases in and out instead of snapping.
  useEffect(() => {
    const scope = heroRef.current
    if (!scope || prefersReducedMotion()) return undefined

    const FRICTION = 3.1 // how fast a throw loses speed, per second
    const REST = 9 // below this speed (px/s) the plate is considered at rest
    const BOUNCE = 0.34 // how much speed an edge gives back

    const items = Array.from(scope.querySelectorAll('[data-grab]'))
      .map((grab) => ({
        grab,
        plate: grab.closest('[data-plate]'),
        float: grab.querySelector('[data-float]'),
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        drag: null,
        sample: { x: 0, y: 0, t: 0 },
        bounds: null,
        frame: 0,
      }))
      .filter((item) => item.plate && item.float)

    if (!items.length) return undefined

    document.querySelectorAll('.plate-grab').forEach((el) => {
      el.dataset.grabbing = 'false'
    })

    const place = (item, rotation = 0) => {
      gsap.set(item.grab, { x: item.x, y: item.y, rotation, force3D: true })
    }

    const settle = (item, duration = 0.75) => {
      gsap.to(item.grab, { rotation: 0, duration, ease: 'power3.out' })
    }

    // The headline block is the plate's no-go area: a dish released on top of
    // the words is eased back out on the shortest path, so being turned away
    // reads as the plate flowing away rather than snapping.
    const copyZone = scope.querySelector('[data-copy-zone]')
    const flowOut = (item) => {
      if (!copyZone) return false

      const rect = item.plate.getBoundingClientRect()
      const zone = copyZone.getBoundingClientRect()
      const pad = 16
      const left = zone.left - pad
      const right = zone.right + pad
      const top = zone.top - pad
      const bottom = zone.bottom + pad

      const over =
        rect.right > left && rect.left < right && rect.bottom > top && rect.top < bottom
      if (!over) return false

      // The four ways out, closest first.
      const exits = [
        { x: left - rect.right, y: 0 },
        { x: right - rect.left, y: 0 },
        { x: 0, y: top - rect.bottom },
        { x: 0, y: bottom - rect.top },
      ].sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))

      const b = item.bounds
      const clampX = (value) => (b ? gsap.utils.clamp(b.minX, b.maxX, value) : value)
      const clampY = (value) => (b ? gsap.utils.clamp(b.minY, b.maxY, value) : value)

      const proxy = {
        x: item.x,
        y: item.y,
        rotation: Number(gsap.getProperty(item.grab, 'rotation')) || 0,
      }
      proxy.toX = clampX(item.x + exits[0].x)
      proxy.toY = clampY(item.y + exits[0].y)
      item.flow = proxy

      gsap.to(proxy, {
        x: proxy.toX,
        y: proxy.toY,
        rotation: 0,
        duration: 0.95,
        ease: 'power3.out',
        overwrite: true,
        onUpdate: () => {
          item.x = proxy.x
          item.y = proxy.y
          place(item, proxy.rotation)
        },
        onComplete: () => {
          item.flow = null
        },
      })
      return true
    }

    // While a plate is held, the same block pushes it away rather than letting
    // it sit behind the words: every move takes a fraction of the way out to the
    // nearest clear edge, so the plate eases away instead of jumping and the
    // cursor can stay over the text without the dish following it there.
    const REPEL = 0.38
    const repel = (item) => {
      const zone = item.zone
      const base = item.base
      if (!zone || !base) return null

      // The plate's box as it would be at the current drag position, measured
      // without waiting a frame for the browser to lay the transform out.
      const left = base.left + item.x
      const top = base.top + item.y
      const right = left + base.w
      const bottom = top + base.h
      if (right <= zone.left || left >= zone.right || bottom <= zone.top || top >= zone.bottom) {
        return null
      }

      const exits = [
        { x: zone.left - right, y: 0 },
        { x: zone.right - left, y: 0 },
        { x: 0, y: zone.top - bottom },
        { x: 0, y: zone.bottom - top },
      ].sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))

      const b = item.bounds
      const toX = b
        ? gsap.utils.clamp(b.minX, b.maxX, item.x + exits[0].x)
        : item.x + exits[0].x
      const toY = b
        ? gsap.utils.clamp(b.minY, b.maxY, item.y + exits[0].y)
        : item.y + exits[0].y
      return { x: (toX - item.x) * REPEL, y: (toY - item.y) * REPEL }
    }

    // The throw: keep the released velocity, bleed it off, hand back a little
    // speed at every edge, and stop once the plate has come to rest.
    const glide = (item) => {
      let last = performance.now()
      const step = (now) => {
        const dt = Math.min((now - last) / 1000, 0.05)
        last = now

        const decay = Math.exp(-FRICTION * dt)
        item.vx *= decay
        item.vy *= decay
        item.x += item.vx * dt
        item.y += item.vy * dt

        const b = item.bounds
        if (b) {
          if (item.x <= b.minX) {
            item.x = b.minX
            item.vx = Math.abs(item.vx) * BOUNCE
          } else if (item.x >= b.maxX) {
            item.x = b.maxX
            item.vx = -Math.abs(item.vx) * BOUNCE
          }
          if (item.y <= b.minY) {
            item.y = b.minY
            item.vy = Math.abs(item.vy) * BOUNCE
          } else if (item.y >= b.maxY) {
            item.y = b.maxY
            item.vy = -Math.abs(item.vy) * BOUNCE
          }
        }

        place(item, gsap.utils.clamp(-12, 12, item.vx * 0.03))

        if (Math.hypot(item.vx, item.vy) < REST) {
          item.frame = 0
          if (!flowOut(item)) settle(item, 0.8)
          return
        }
        item.frame = requestAnimationFrame(step)
      }
      item.frame = requestAnimationFrame(step)
    }

    items.forEach((item) => {
      item.onDown = (event) => {
        if (event.button !== 0) return

        if (item.frame) {
          cancelAnimationFrame(item.frame)
          item.frame = 0
        }
        if (item.flow) {
          gsap.killTweensOf(item.flow)
          item.flow = null
        }

        // Where this plate may be placed: anywhere on the page, so the cursor
        // can carry a dish to any corner of the window and leave it there. The
        // limits are the viewport edges, not the hero column.
        const rect = item.plate.getBoundingClientRect()
        const stage = {
          left: 0,
          top: 0,
          right: document.documentElement.clientWidth,
          bottom: window.innerHeight,
        }
        item.bounds = {
          minX: item.x + (stage.left - rect.left),
          maxX: item.x + (stage.right - rect.right),
          minY: item.y + (stage.top - rect.top),
          maxY: item.y + (stage.bottom - rect.bottom),
        }
        if (item.bounds.minX > item.bounds.maxX) {
          item.bounds.minX = item.bounds.maxX = item.x
        }
        if (item.bounds.minY > item.bounds.maxY) {
          item.bounds.minY = item.bounds.maxY = item.y
        }

        // The plate's own box relative to its drag offset, and the no-go block
        // it has to keep out of while it is being held.
        item.base = { left: rect.left - item.x, top: rect.top - item.y, w: rect.width, h: rect.height }
        const zoneRect = copyZone ? copyZone.getBoundingClientRect() : null
        item.zone = zoneRect
          ? {
              left: zoneRect.left - 10,
              right: zoneRect.right + 10,
              top: zoneRect.top - 10,
              bottom: zoneRect.bottom + 10,
            }
          : null

        item.drag = { px: event.clientX, py: event.clientY, ox: item.x, oy: item.y }
        item.sample = { x: event.clientX, y: event.clientY, t: performance.now() }
        item.vx = 0
        item.vy = 0
        item.grab.dataset.grabbing = 'true'
        item.grab.style.zIndex = '30'
        item.grab.setPointerCapture?.(event.pointerId)
        // Freeze the idle drift while the plate is held, so it sits still in
        // the hand, and let it carry on from the same beat once released.
        gsap.getTweensOf(item.float).forEach((tween) => tween.pause())
        event.preventDefault()
      }

      item.onMove = (event) => {
        if (!item.drag) return

        const now = performance.now()
        item.x = item.drag.ox + (event.clientX - item.drag.px)
        item.y = item.drag.oy + (event.clientY - item.drag.py)

        const dt = Math.max(now - item.sample.t, 8) / 1000
        const stepX = (event.clientX - item.sample.x) / dt
        const stepY = (event.clientY - item.sample.y) / dt
        item.vx = item.vx * 0.68 + stepX * 0.32
        item.vy = item.vy * 0.68 + stepY * 0.32
        item.sample = { x: event.clientX, y: event.clientY, t: now }

        const shove = repel(item)
        if (shove) {
          // Carry the drag origin along with the push, so the next move eases
          // on from where the plate was sent instead of snapping back under
          // the cursor.
          item.drag.ox += shove.x
          item.drag.oy += shove.y
          item.x += shove.x
          item.y += shove.y
        }

        place(item, gsap.utils.clamp(-8, 8, item.vx * 0.012))
      }

      item.onUp = () => {
        if (!item.drag) return
        item.drag = null
        item.grab.dataset.grabbing = 'false'
        item.grab.style.zIndex = ''
        gsap.getTweensOf(item.float).forEach((tween) => tween.resume())

        // A pointer that had already stopped before release throws nothing.
        if (performance.now() - item.sample.t > 90) {
          item.vx = 0
          item.vy = 0
        }
        item.vx = gsap.utils.clamp(-2400, 2400, item.vx)
        item.vy = gsap.utils.clamp(-2400, 2400, item.vy)

        // A plate dropped over the headline is let out first; anything else
        // keeps its throw, or settles where it lands.
        if (flowOut(item)) return
        if (Math.hypot(item.vx, item.vy) > 45) glide(item)
        else settle(item)
      }

      item.grab.addEventListener('pointerdown', item.onDown)
      item.grab.addEventListener('pointermove', item.onMove)
      item.grab.addEventListener('pointerup', item.onUp)
      item.grab.addEventListener('pointercancel', item.onUp)
    })

    return () => {
      items.forEach((item) => {
        if (item.frame) cancelAnimationFrame(item.frame)
        item.grab.removeEventListener('pointerdown', item.onDown)
        item.grab.removeEventListener('pointermove', item.onMove)
        item.grab.removeEventListener('pointerup', item.onUp)
        item.grab.removeEventListener('pointercancel', item.onUp)
      })
    }
  }, [])

  // Every reload should start the arrival from the beginning.
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-cream">
      {/* Soft gradient wash behind the plates. The hero section is positioned
          above it, so the food and copy stay crisp while the colour drifts. */}
      <AuroraField fixed />
      {/* A colour wash that trails the pointer, above the drifting aurora and
          below the plates, so the photos keep their own colour. */}
      <CursorAura />

      {/* No navigation bar: the mark and one way in, floating over the scene. */}
      <div ref={navRef} className="pointer-events-none absolute inset-x-0 top-0 z-40">
        <div className="mx-auto flex w-full max-w-[1220px] items-center justify-between gap-4 px-5 py-5 sm:px-8 sm:py-6">
          <NavFloat>
            <span className="pointer-events-auto inline-flex rounded-full focus-ring" aria-label="NutriVision">
              <Logo />
            </span>
          </NavFloat>

          <NavFloat>
            <button
              type="button"
              onClick={onSignIn}
              className="pointer-events-auto inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-forest px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-cream ring-1 ring-gilt/40 transition hover:bg-[#0f4224] focus-ring"
            >
              <LiftLabel>Get started</LiftLabel> <ArrowRight size={13} />
            </button>
          </NavFloat>
        </div>
      </div>

      {/* Hero showcase — the only thing on the page */}
      <section
        ref={heroRef}
        className="hero-stage relative mx-auto flex w-full max-w-[1220px] flex-1 flex-col justify-center px-5 pb-12 pt-28 sm:px-8 sm:pb-16 sm:pt-32"
        style={{ perspective: '1400px' }}
      >
        <div className="relative flex min-h-[calc(100svh-200px)] items-center justify-center">
          {heroFoods.map((photo, index) => (
            <div
              key={photo.src}
              data-plate
              data-from={JSON.stringify(photo.from)}
              className={cx('pointer-events-none absolute z-10 hidden lg:block', photo.className)}
            >
              <div data-tilt data-depth={photo.depth} className="relative h-full w-full">
                {/* The plate itself is the handle: GSAP writes the drag offset
                    here, so the parallax above it and the float inside it keep
                    their own transforms untouched. */}
                <div data-grab className="plate-grab pointer-events-auto relative h-full w-full">
                  <div data-float className="relative h-full w-full">
                    <span className="hero-plate-glow absolute -inset-2 -z-10 rounded-full" />
                    <span className="hero-plate-disc relative block h-full w-full shadow-[0_26px_50px_-26px_rgba(20,40,28,0.55)] ring-1 ring-gilt/25">
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        width={512}
                        height={512}
                        loading={index < 2 ? 'eager' : 'lazy'}
                        decoding="async"
                        fetchPriority={index === 0 ? 'high' : 'auto'}
                        draggable={false}
                        className="scale-[1.06] object-cover mix-blend-multiply"
                      />
                    </span>
                    {photo.name && photo.kcal ? (
                      <span className="absolute -bottom-2 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-cream px-2.5 py-1 text-[10px] font-bold text-ink shadow-sm sm:block">
                        {photo.name} · {photo.kcal} kcal
                        <span className="font-medium text-muted"> / 100 g</span>
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Copy sits above the lower plates but under the top ones. The
              plates treat this block as their own space: a plate released on
              top of it flows back out instead of being left behind the words. */}
          <div data-copy-zone className="relative z-20 mx-auto max-w-[660px] px-1 text-center">
            <div data-hero-copy className="flex justify-center">
              <span className="luxe-eyebrow">Camera-first nutrition</span>
            </div>
            <h1
              data-hero-copy
              className="luxe-title mt-5 text-[44px] leading-[0.95] text-ink sm:text-[66px] lg:text-[80px]"
            >
              Know what&rsquo;s
              <br className="hidden sm:block" /> on your <em>plate.</em>
            </h1>
            <p
              data-hero-copy
              className="mx-auto mt-5 max-w-[520px] font-luxe text-[18px] font-medium leading-[1.5] text-muted sm:text-[21px]"
            >
              Photograph a meal and NutriVision names it, weighs it, and lays out the energy, the
              macros and 17 vitamins and minerals — recognised right here in your browser.
            </p>
            <div
              data-hero-copy
              className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row"
            >
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-forest px-8 text-[11px] font-bold uppercase tracking-[0.18em] text-cream ring-1 ring-gilt/40 transition hover:bg-[#0f4224] focus-ring sm:w-auto"
              >
                <Camera size={15} /> <LiftLabel>Start scanning</LiftLabel>
              </button>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex h-12 w-full items-center justify-center gap-2 px-2 font-luxe text-[19px] font-medium italic text-ink/75 underline decoration-gilt/50 decoration-1 underline-offset-[7px] transition hover:text-forest hover:decoration-gilt focus-ring sm:w-auto"
              >
                <LiftLabel>Browse the food library</LiftLabel> <ArrowUpRight size={15} className="not-italic" />
              </button>
            </div>
            {/* Phones and tablets get the same food as a row of plates under
                the buttons, still flying in from their own sides and still
                grabbable with a finger. */}
            <div className="mt-8 flex items-end justify-center gap-3 lg:hidden">
              {heroFoods.slice(0, 3).map((photo, index) => (
                <div
                  key={`strip-${photo.src}`}
                  data-plate
                  data-from={JSON.stringify({ x: index === 1 ? 0.2 : -0.3, y: index === 1 ? -0.6 : 0.5 })}
                  className={cx(
                    'pointer-events-none',
                    index === 1 ? 'h-[108px] w-[108px]' : 'h-[82px] w-[82px]',
                    index === 2 ? 'hidden sm:block' : '',
                  )}
                  style={{ zIndex: 20 }}
                >
                  <div data-tilt data-depth={16 + index * 8} className="relative h-full w-full">
                    <div data-grab className="plate-grab pointer-events-auto relative h-full w-full">
                      <div data-float className="relative h-full w-full">
                        <span className="hero-plate-glow absolute -inset-2 -z-10 rounded-full" />
                        <span className="hero-plate-disc relative block h-full w-full shadow-[0_18px_34px_-20px_rgba(20,40,28,0.5)] ring-1 ring-gilt/25">
                          <img
                            src={photo.src}
                            alt={photo.alt}
                            width={512}
                            height={512}
                            loading="eager"
                            decoding="async"
                            draggable={false}
                            className="scale-[1.06] object-cover mix-blend-multiply"
                          />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div
              data-hero-copy
              className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted"
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={12} className="text-moss" /> Recognition runs on your device
              </span>
              <span className="hidden h-1 w-1 rounded-full bg-line sm:block" />
              <span>USDA reference values</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
