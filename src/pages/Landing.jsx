import { useEffect, useMemo, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  ChevronRight,
  Leaf,
  ScanLine,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react'
import { FOODS, getFood } from '../data/foods.js'
import { CLASS_TO_FOOD } from '../data/dishModel.js'
import { MICRO_NUTRIENTS, microFor } from '../lib/micronutrients.js'
import { scaleNutrition } from '../lib/nutrition.js'
import { ingredientsFor, allergensFor } from '../lib/ingredients.js'
import { gsap, prefersReducedMotion, setupMotion } from '../lib/animate.js'
import { cx } from '../lib/utils.js'

/**
 * The public front page.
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
    className: 'left-[24%] top-[-2%] hidden h-[92px] w-[92px] xl:block xl:h-[120px] xl:w-[120px]',
    mobile: 'hidden',
    from: { x: -0.5, y: -0.9 },
    depth: 16,
    label: false,
  },
  {
    src: '/images/landing/pancakes.jpg',
    alt: 'A stack of pancakes with strawberries',
    food: 'pancakes',
    className: 'right-[23%] bottom-[2%] hidden h-[104px] w-[104px] xl:block xl:h-[132px] xl:w-[132px]',
    mobile: 'hidden',
    from: { x: 0.6, y: 1 },
    depth: 18,
    label: false,
  },
]

const FEATURES = [
  {
    title: 'Recognition that runs on your device',
    body: 'A food-classification model reads the photo in the browser. Nothing is uploaded, so the picture stays exactly where it was taken.',
  },
  {
    title: 'A portion you can correct',
    body: 'NutriVision proposes a typical serving in grams. Move the slider and every number rescales from the USDA per-100 g record behind it.',
  },
  {
    title: 'The whole label, not just calories',
    body: 'Macros plus 17 vitamins and minerals with their % daily value. A nutrient with no published record reads 0 and is marked as missing rather than invented.',
  },
  {
    title: 'A diary that only adds what you ate',
    body: 'A scan lands on a review page that asks the one question that matters — did you eat this today? Only a yes reaches your daily totals.',
  },
]

const STEPS = [
  {
    n: '01',
    title: 'Take or upload a photo',
    body: 'The scanner checks the frame first: no food in it, or a photo that should never reach an app, and it stops before anything is saved.',
  },
  {
    n: '02',
    title: 'Review what it found',
    body: 'The matched dish, its weight, its ingredients and its full nutrition breakdown appear on one page, ready to adjust.',
  },
  {
    n: '03',
    title: 'Say whether you ate it',
    body: 'Choose “Yes” and the meal is written into today with its energy, macros, vitamins and minerals. Choose “Not today” and nothing is logged.',
  },
]

const LIBRARY_IDS = [
  'apple',
  'broccoli',
  'salmon',
  'pizza',
  'egg',
  'rice',
  'avocado',
  'samosa',
]

const MARQUEE = [
  'Fruit',
  'Vegetables',
  'Grains',
  'Protein',
  'Dairy',
  'Nuts',
  'Dishes',
  'Vitamins',
  'Minerals',
  'Portions',
]

function Logo({ tone = 'ink' }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-lime">
        <Leaf size={19} strokeWidth={2.2} />
      </span>
      <span className="whitespace-nowrap leading-tight">
        <span
          className={cx(
            'block font-display text-[16px] font-extrabold tracking-tight',
            tone === 'cream' ? 'text-cream' : 'text-ink',
          )}
        >
          NutriVision
        </span>
        <span
          className={cx(
            'block text-[9.5px] font-semibold uppercase tracking-[0.22em]',
            tone === 'cream' ? 'text-cream/55' : 'text-muted',
          )}
        >
          Food intelligence
        </span>
      </span>
    </span>
  )
}

function SectionLabel({ children }) {
  return <p className="luxe-eyebrow">{children}</p>
}

export default function Landing({ signedIn = false, onSignIn, onOpenApp }) {
  const heroRef = useRef(null)
  const navigate = useNavigate()

  const stats = useMemo(() => {
    const classes = Object.keys(CLASS_TO_FOOD).length
    return [
      { value: String(classes), label: 'foods recognised' },
      { value: String(FOODS.length), label: 'reference foods' },
      { value: String(MICRO_NUTRIENTS.length), label: 'vitamins & minerals' },
      { value: '0', label: 'photos uploaded' },
    ]
  }, [])

  const heroFoods = useMemo(
    () =>
      HERO_PHOTOS.map((photo) => {
        const food = getFood(photo.food)
        return { ...photo, kcal: food ? food.per100.kcal : null, name: food ? food.name : '' }
      }),
    [],
  )

  const samosa = getFood('samosa')
  const samosaGrams = 120
  const samosaNutrition = useMemo(
    () => scaleNutrition(samosa.per100, samosaGrams),
    [samosa],
  )
  const samosaIngredients = useMemo(() => ingredientsFor('samosa', samosaGrams), [])
  const samosaAllergens = useMemo(() => allergensFor('samosa'), [])
  const broccoliMicro = useMemo(
    () => microFor('broccoli', 90).filter((row) => row.percent > 0).slice(0, 6),
    [],
  )
  const libraryFoods = useMemo(
    () => LIBRARY_IDS.map((id) => getFood(id)).filter(Boolean),
    [],
  )

  const goPrimary = () => (signedIn ? onOpenApp?.() : onSignIn?.())
  const goLibrary = () => (signedIn ? navigate('/library') : onSignIn?.())
  const goScan = () => (signedIn ? navigate('/scan') : onSignIn?.())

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

  // Every reload should start at the top of the story, so a restored scroll
  // position is cleared as the page mounts.
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="min-h-screen overflow-x-clip bg-cream">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-cream/90 backdrop-blur">
        <div className="mx-auto flex h-[74px] w-full max-w-[1220px] items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" className="focus-ring rounded-lg" aria-label="NutriVision home">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-7 whitespace-nowrap text-[12.5px] font-semibold text-muted lg:flex">
            <a href="#how" className="transition hover:text-ink">
              How it works
            </a>
            <a href="#nutrition" className="transition hover:text-ink">
              Nutrition
            </a>
            <a href="#library" className="transition hover:text-ink">
              Food library
            </a>
            <a href="#about" className="transition hover:text-ink">
              About the data
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {signedIn ? (
              <button
                type="button"
                onClick={onOpenApp}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-forest px-5 py-2.5 text-[12.5px] font-bold text-cream transition hover:bg-[#0f4224] focus-ring"
              >
                Open the app <ArrowRight size={14} />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="hidden whitespace-nowrap rounded-full px-4 py-2.5 text-[12.5px] font-bold text-ink transition hover:text-moss sm:inline-flex focus-ring"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={goPrimary}
                  className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-[12.5px] font-bold text-cream transition hover:bg-[#0f4224] focus-ring"
                >
                  Get started <ArrowRight size={14} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section
        ref={heroRef}
        className="hero-stage relative mx-auto w-full max-w-[1220px] px-5 pb-16 pt-10 sm:px-8 sm:pb-20 sm:pt-14"
        style={{ perspective: '1400px' }}
      >
        <div className="relative flex min-h-[520px] items-center justify-center sm:min-h-[600px] lg:min-h-[660px]">
          {heroFoods.map((photo, index) => (
            <div
              key={photo.src}
              data-plate
              data-from={JSON.stringify(photo.from)}
              className={cx('pointer-events-none absolute z-10 hidden lg:block', photo.className)}
            >
              <div data-tilt data-depth={photo.depth} className="relative h-full w-full">
                <div data-float className="relative h-full w-full">
                  <span className="absolute inset-0 -z-10 rounded-full bg-[#efe7d6]/70 blur-[18px]" />
                  <span className="relative block h-full w-full overflow-hidden rounded-full bg-white shadow-[0_26px_50px_-26px_rgba(20,40,28,0.55)] ring-1 ring-gilt/25">
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      loading={index < 2 ? 'eager' : 'lazy'}
                      className="h-full w-full scale-[1.06] object-cover mix-blend-multiply"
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
              macros and 17 vitamins and minerals — with the whole scan happening on your device.
            </p>
            <div
              data-hero-copy
              className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row"
            >
              <button
                type="button"
                onClick={goScan}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-forest px-7 text-[13px] font-bold text-cream transition hover:bg-[#0f4224] focus-ring sm:w-auto"
              >
                <Camera size={16} /> {signedIn ? 'Scan a meal' : 'Start scanning'}
              </button>
              <button
                type="button"
                onClick={goLibrary}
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
                      <span className="relative block h-full w-full overflow-hidden rounded-full bg-white shadow-[0_18px_34px_-20px_rgba(20,40,28,0.5)] ring-1 ring-gilt/25">
                        <img
                          src={photo.src}
                          alt={photo.alt}
                          loading="eager"
                          className="h-full w-full scale-[1.06] object-cover mix-blend-multiply"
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
                <ShieldCheck size={12} className="text-moss" /> Photos never leave the browser
              </span>
              <span className="hidden h-1 w-1 rounded-full bg-line sm:block" />
              <span>USDA reference values</span>
            </div>
          </div>
        </div>

        {/* Hero stats */}
        <div
          data-hero-copy
          className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:mt-2 sm:grid-cols-4"
        >
          {stats.map((stat) => (
            <div key={stat.label} className="bg-[#FCFAF5] px-4 py-4 text-center">
              <p className="font-display text-[26px] font-extrabold leading-none text-forest">
                {stat.value}
              </p>
              <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Marquee */}
      <div className="relative overflow-hidden border-y border-forest/20 bg-forest py-3.5">
        <div className="marquee-track flex w-max items-center gap-8">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center gap-8" aria-hidden={copy === 1}>
              {MARQUEE.map((word) => (
                <span
                  key={`${copy}-${word}`}
                  className="flex items-center gap-8 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.3em] text-cream/65"
                >
                  {word}
                  <span className="h-1 w-1 rotate-45 bg-lime/70" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* What it does */}
      <section id="about" className="mx-auto w-full max-w-[1220px] px-5 py-20 sm:px-8 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <SectionLabel>What NutriVision does</SectionLabel>
            <h2 className="luxe-title mt-4 text-[34px] text-ink sm:text-[46px]">
              A scan you can
              <br />
              <em>actually trust.</em>
            </h2>
            <p className="mt-4 max-w-[380px] text-[13.5px] leading-relaxed text-muted">
              Most food apps guess and then hide the guess behind a friendly score. This one shows
              the dish, the weight, the ingredients and where every value came from.
            </p>
            <div className="luxe-rule my-7 max-w-[300px]" />
            <p className="flex items-center gap-2 text-[11.5px] font-semibold text-forest">
              <ScanLine size={14} /> TensorFlow.js, running locally
            </p>
          </div>

          <ol className="divide-y divide-line border-y border-line">
            {FEATURES.map((feature, index) => (
              <li key={feature.title} className="flex gap-5 py-6 first:pt-7 last:pb-7">
                <span className="font-display text-[11px] font-extrabold tracking-[0.18em] text-gilt">
                  0{index + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="text-[16px] font-extrabold leading-snug text-ink sm:text-[17px]">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{feature.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-y border-line bg-[#FCFAF5]">
        <div className="mx-auto w-full max-w-[1220px] px-5 py-20 sm:px-8 sm:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <SectionLabel>Three steps</SectionLabel>
              <h2 className="luxe-title mt-4 text-[34px] text-ink sm:text-[46px]">
                From photo to <em>diary.</em>
              </h2>
            </div>
            <p className="max-w-[300px] text-[12.5px] leading-relaxed text-muted">
              A scan is a suggestion until you confirm it. Nothing is added to your day behind your
              back.
            </p>
          </div>

          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.n} className="relative bg-white px-6 py-8 sm:px-7 sm:py-9">
                <span className="font-display text-[40px] font-extrabold leading-none text-sand">
                  {step.n}
                </span>
                <h3 className="mt-3 text-[16px] font-extrabold text-ink">{step.title}</h3>
                <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{step.body}</p>
                <ChevronRight
                  size={16}
                  className="absolute right-5 top-6 hidden text-line md:block"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Real numbers */}
      <section id="nutrition" className="mx-auto w-full max-w-[1220px] px-5 py-20 sm:px-8 sm:py-24">
        <div className="max-w-[620px]">
          <SectionLabel>The plate, itemised</SectionLabel>
          <h2 className="luxe-title mt-4 text-[34px] text-ink sm:text-[46px]">
            Energy, macros, and the <em>rest of the label.</em>
          </h2>
          <p className="mt-4 text-[13.5px] leading-relaxed text-muted">
            These two cards are built from the same tables the app uses — a 120 g samosa from the
            dish dataset and 90 g of broccoli from the USDA micronutrient record.
          </p>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {/* Dish card */}
          <article className="luxe-card p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-gilt">Dish</p>
                <h3 className="luxe-title mt-2 text-[26px] text-ink">{samosa.name}</h3>
                <p className="mt-1 text-[11.5px] font-semibold text-muted">
                  {samosaGrams} g · {samosa.category}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-display text-[34px] font-extrabold leading-none text-forest">
                  {samosaNutrition.kcal}
                </p>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">kcal</p>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {[
                ['Protein', samosaNutrition.protein],
                ['Carbohydrates', samosaNutrition.carbs],
                ['Fat', samosaNutrition.fat],
                ['Fibre', samosaNutrition.fiber],
                ['Sugar', samosaNutrition.sugar],
              ].map(([label, grams]) => (
                <div key={label}>
                  <div className="flex items-baseline justify-between text-[12px]">
                    <span className="font-semibold text-ink">{label}</span>
                    <span className="font-bold text-muted">{grams} g</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sand">
                    <div
                      className="h-full rounded-full bg-moss/80"
                      style={{ width: `${Math.min(100, (grams / samosaGrams) * 100 * 3)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 border-t border-line pt-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-gilt">
                Ingredients
              </p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                {samosaIngredients.map((item) => item.name).join(' · ')}
              </p>
              {samosaAllergens.length ? (
                <p className="mt-2 text-[11px] font-bold text-clay">
                  Allergens: {samosaAllergens.join(', ')}
                </p>
              ) : null}
            </div>
          </article>

          {/* Micro card */}
          <article className="luxe-card overflow-hidden p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-gilt">
                  Vitamins &amp; minerals
                </p>
                <h3 className="luxe-title mt-2 text-[26px] text-ink">Broccoli, 90 g</h3>
                <p className="mt-1 text-[11.5px] font-semibold text-muted">
                  % of the FDA daily value
                </p>
              </div>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-limeSoft text-[22px]">
                🥦
              </span>
            </div>

            <ul className="mt-6 space-y-3.5">
              {broccoliMicro.map((row) => (
                <li key={row.key}>
                  <div className="flex items-baseline justify-between gap-3 text-[12px]">
                    <span className="font-semibold text-ink">{row.label}</span>
                    <span className="shrink-0 font-bold text-forest">
                      {row.percent}%
                      <span className="ml-1 font-medium text-muted">
                        {row.value} {row.unit}
                      </span>
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sand">
                    <div
                      className="h-full rounded-full bg-gilt/80"
                      style={{ width: `${Math.min(100, row.percent)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>

            <p className="mt-6 border-t border-line pt-4 text-[11px] leading-relaxed text-muted">
              {MICRO_NUTRIENTS.length} nutrients are tracked for every food. A nutrient with no
              published record shows 0% and is labelled as missing, never filled in.
            </p>
          </article>
        </div>
      </section>

      {/* Library */}
      <section id="library" className="border-y border-line bg-[#FCFAF5]">
        <div className="mx-auto w-full max-w-[1220px] px-5 py-20 sm:px-8 sm:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <SectionLabel>The reference shelf</SectionLabel>
              <h2 className="luxe-title mt-4 text-[34px] text-ink sm:text-[46px]">
                {FOODS.length} foods, <em>openly documented.</em>
              </h2>
            </div>
            <button
              type="button"
              onClick={goLibrary}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-5 py-2.5 text-[12.5px] font-bold text-ink transition hover:border-gilt/50 focus-ring"
            >
              Open the food library <ArrowUpRight size={15} />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {libraryFoods.map((food) => (
              <div
                key={food.id}
                className="group rounded-2xl border border-line bg-white px-4 py-5 text-center transition hover:border-gilt/45 hover:shadow-card"
              >
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sand text-[30px]">
                  {food.emoji}
                </span>
                <p className="mt-3 truncate text-[12.5px] font-bold text-ink">{food.name}</p>
                <p className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {food.per100.kcal} kcal / 100 g
                </p>
              </div>
            ))}
          </div>

          <p className="mt-6 flex items-center gap-2 text-[11.5px] text-muted">
            <Check size={13} className="text-moss" />
            Every row carries its per-100 g USDA record, ingredients and allergens.
          </p>
        </div>
      </section>

      {/* Closing */}
      <section className="mx-auto w-full max-w-[1220px] px-5 py-16 sm:px-8 sm:py-20">
        <div className="relative overflow-hidden rounded-[28px] bg-forest px-6 py-14 text-center sm:px-12 sm:py-16">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full border border-cream/10"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full border border-cream/10"
          />
          <div className="relative">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-lime/80">
              Your next meal
            </p>
            <h2 className="luxe-title mx-auto mt-4 max-w-[560px] text-[34px] leading-[1.05] text-cream sm:text-[48px]">
              Point the camera. <em className="on-forest">Know the numbers.</em>
            </h2>
            <p className="mx-auto mt-4 max-w-[430px] text-[13px] leading-relaxed text-cream/65">
              Free to start, everything saved to your own account, and no photo ever uploaded.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={goPrimary}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-lime px-7 text-[13px] font-bold text-forest transition hover:bg-[#cdf395] focus-ring sm:w-auto"
              >
                {signedIn ? 'Open the app' : 'Create your account'} <ArrowRight size={15} />
              </button>
              <button
                type="button"
                onClick={goLibrary}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-cream/25 px-6 text-[13px] font-bold text-cream transition hover:border-cream/50 focus-ring sm:w-auto"
              >
                See the food library
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line bg-[#FCFAF5]">
        <div className="mx-auto w-full max-w-[1220px] px-5 py-12 sm:px-8">
          <div className="flex flex-wrap items-start justify-between gap-8">
            <div className="max-w-[300px]">
              <Logo />
              <p className="mt-4 text-[11.5px] leading-relaxed text-muted">
                A camera-first nutrition diary that shows its working: the dish, the weight, the
                ingredients and the source of every value.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-x-12 gap-y-6 text-[12px] sm:grid-cols-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gilt">App</p>
                <ul className="mt-3 space-y-2 font-semibold text-muted">
                  <li>
                    <button type="button" onClick={goScan} className="transition hover:text-ink">
                      Food scanner
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={goLibrary} className="transition hover:text-ink">
                      Food library
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={goPrimary} className="transition hover:text-ink">
                      Daily diary
                    </button>
                  </li>
                </ul>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gilt">Page</p>
                <ul className="mt-3 space-y-2 font-semibold text-muted">
                  <li>
                    <a href="#how" className="transition hover:text-ink">
                      How it works
                    </a>
                  </li>
                  <li>
                    <a href="#nutrition" className="transition hover:text-ink">
                      Nutrition
                    </a>
                  </li>
                  <li>
                    <a href="#about" className="transition hover:text-ink">
                      About the data
                    </a>
                  </li>
                </ul>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gilt">
                  Sources
                </p>
                <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
                  USDA FoodData Central — SR Legacy (2018) and FNDDS (2021–2023).
                  <br />
                  Food-101 for the recognition classes.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-[10.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-1.5">
              <UtensilsCrossed size={12} /> NutriVision — estimates only, not a medical device.
            </p>
            <p>© {new Date().getFullYear()} NutriVision</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
