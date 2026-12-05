import { useEffect, useMemo, useRef } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Leaf,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import AuroraField from '../components/AuroraField.jsx'
import CursorAura from '../components/CursorAura.jsx'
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
    label: true,
  },
  {
    src: '/images/landing/pizza.jpg',
    alt: 'A whole margherita pizza',
    food: 'pizza',
    className: 'right-[1%] top-[2%] h-[158px] w-[158px] xl:h-[214px] xl:w-[214px]',
    mobile: 'absolute right-[-26px] top-[2%] h-[104px] w-[104px]',
    from: { x: 1.2, y: -0.35 },
    depth: 44,
    label: true,
  },
  {
    src: '/images/landing/salmon.jpg',
    alt: 'Grilled salmon with lemon and dill',
    food: 'salmon',
    className: 'left-[7%] bottom-[10%] h-[112px] w-[112px] xl:h-[152px] xl:w-[152px]',
    mobile: 'absolute left-[4%] bottom-[6%] h-[88px] w-[88px]',
    from: { x: -1.3, y: 0.55 },
    depth: 22,
    label: false,
  },
  {
    src: '/images/landing/samosa.jpg',
    alt: 'Samosas with mint chutney',
    food: 'samosa',
    className: 'right-[8%] bottom-[16%] h-[118px] w-[118px] xl:h-[162px] xl:w-[162px]',
    mobile: 'absolute right-[2%] bottom-[12%] h-[92px] w-[92px]',
    from: { x: 1.35, y: 0.5 },
    depth: 34,
    label: true,
  },
  {
    src: '/images/landing/mango.jpg',
    alt: 'Sliced mango with blueberries',
    food: 'mango',
    className: 'left-[24%] top-[-2%] h-[92px] w-[92px] xl:h-[120px] xl:w-[120px]',
    mobile: 'hidden',
    from: { x: -0.5, y: -0.9 },
    depth: 16,
    label: false,
  },
  {
    src: '/images/landing/pancakes.jpg',
    alt: 'A stack of pancakes with strawberries',
    food: 'pancakes',
    className: 'right-[23%] bottom-[2%] h-[104px] w-[104px] xl:h-[132px] xl:w-[132px]',
    mobile: 'hidden',
    from: { x: 0.6, y: 1 },
    depth: 18,
    label: false,
  },
]

function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-lime">
        <Leaf size={19} strokeWidth={2.2} />
      </span>
      <span className="whitespace-nowrap leading-tight">
        <span className="block font-display text-[16px] font-extrabold tracking-tight text-ink">
          NutriVision
        </span>
        <span className="block text-[9.5px] font-semibold uppercase tracking-[0.22em] text-muted">
          Food intelligence
        </span>
      </span>
    </span>
  )
}

export default function Landing({ onSignIn }) {
  const heroRef = useRef(null)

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

  // Every reload should start the arrival from the beginning.
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-cream">
      {/* Soft gradient wash behind the plates. The hero section is positioned
          above it, so the food and copy stay crisp while the colour drifts. */}
      <AuroraField fixed />
      {/* A colour wash that trails the pointer, above the drifting aurora and
          below the plates, so the photos keep their own colour. */}
      <CursorAura />

      <header className="sticky top-0 z-40 border-b border-line/70 bg-cream/90 backdrop-blur">
        <div className="mx-auto flex h-[74px] w-full max-w-[1220px] items-center justify-between gap-4 px-5 sm:px-8">
          <span className="focus-ring rounded-lg" aria-label="NutriVision">
            <Logo />
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onSignIn}
              className="hidden whitespace-nowrap rounded-full px-4 py-2.5 text-[12.5px] font-bold text-ink transition hover:text-moss sm:inline-flex focus-ring"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-forest px-5 py-2.5 text-[12.5px] font-bold text-cream transition hover:bg-[#0f4224] focus-ring"
            >
              Get started <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Hero showcase — the only thing on the page */}
      <section
        ref={heroRef}
        className="hero-stage relative mx-auto flex w-full max-w-[1220px] flex-1 flex-col justify-center px-5 pb-12 pt-8 sm:px-8 sm:pb-16 sm:pt-10"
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
                  {photo.label && photo.kcal ? (
                    <span className="absolute -bottom-2 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-cream px-2.5 py-1 text-[10px] font-bold text-ink shadow-sm sm:block">
                      {photo.name} · {photo.kcal} kcal
                      <span className="font-medium text-muted"> / 100 g</span>
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          ))}

          {/* Copy sits above the lower plates but under the top ones */}
          <div className="relative z-20 mx-auto max-w-[660px] px-1 text-center">
            <div data-hero-copy>
              <span className="inline-flex items-center gap-2 rounded-full border border-gilt/35 bg-white/70 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.26em] text-gilt">
                <Sparkles size={12} /> Camera-first nutrition
              </span>
            </div>
            <h1
              data-hero-copy
              className="luxe-title mt-5 text-[42px] leading-[0.98] text-ink sm:text-[64px] lg:text-[76px]"
            >
              Know what&rsquo;s
              <br className="hidden sm:block" /> on your <em>plate.</em>
            </h1>
            <p
              data-hero-copy
              className="mx-auto mt-5 max-w-[490px] text-[13.5px] leading-relaxed text-muted sm:text-[15px]"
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
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-forest px-7 text-[13px] font-bold text-cream transition hover:bg-[#0f4224] focus-ring sm:w-auto"
              >
                <Camera size={16} /> Start scanning
              </button>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-line bg-white/80 px-6 text-[13px] font-bold text-ink transition hover:border-gilt/50 focus-ring sm:w-auto"
              >
                Browse the food library <ArrowUpRight size={15} />
              </button>
            </div>
            {/* Phones and tablets get the same food as a row of plates under
                the buttons, still flying in from their own sides. */}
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
                >
                  <div data-tilt data-depth={16 + index * 8} className="h-full w-full">
                    <div data-float className="h-full w-full">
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
