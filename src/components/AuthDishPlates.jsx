/**
 * Plated dishes hanging in the sign-in panel.
 *
 * They are the same photographic plates the front page uses, so the two
 * screens read as one place: a few real meals drifting against the forest
 * panel, clear of the copy. Decorative only — `aria-hidden`, pointer-events
 * off — and still when the visitor asks for reduced motion.
 */

const DISHES = [
  {
    src: '/images/landing/salad.jpg',
    alt: '',
    size: 152,
    position: 'right-[-2.5rem] top-[7%]',
    delay: '0s',
    drift: '9px',
  },
  {
    src: '/images/landing/pancakes.jpg',
    alt: '',
    size: 112,
    position: 'right-[3.5rem] top-[27%]',
    delay: '1.1s',
    drift: '7px',
  },
  {
    src: '/images/landing/pizza.jpg',
    alt: '',
    size: 196,
    position: 'right-[-1.25rem] bottom-[13%]',
    delay: '0.6s',
    drift: '12px',
  },
  {
    src: '/images/landing/samosa.jpg',
    alt: '',
    size: 96,
    position: 'right-[7rem] bottom-[4%]',
    delay: '1.6s',
    drift: '6px',
  },
]

const KEYFRAMES = `
@keyframes auth-dish-float {
  0%, 100% { transform: translate3d(0, calc(var(--drift, 10px) * -1), 0) rotate(-1.4deg); }
  50% { transform: translate3d(0, var(--drift, 10px), 0) rotate(1.4deg); }
}
.auth-dish {
  animation: auth-dish-float 8s ease-in-out infinite;
  will-change: transform;
}
.auth-dish-disc {
  transition: box-shadow 500ms ease;
}
@media (prefers-reduced-motion: reduce) {
  .auth-dish {
    animation: none;
  }
}
`

export default function AuthDishPlates() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none overflow-hidden"
    >
      <style>{KEYFRAMES}</style>
      {DISHES.map((dish) => (
        <span
          key={dish.src}
          className={`auth-dish absolute block ${dish.position}`}
          style={{ width: dish.size, height: dish.size, animationDelay: dish.delay, '--drift': dish.drift }}
        >
          <span className="absolute -inset-3 -z-10 rounded-full bg-[radial-gradient(circle_at_50%_50%,rgba(190,235,122,0.22),rgba(190,235,122,0)_70%)]" />
          <span className="auth-dish-disc hero-plate-disc relative block h-full w-full shadow-[0_30px_60px_-28px_rgba(0,0,0,0.75)] ring-1 ring-cream/25">
            <img
              src={dish.src}
              alt={dish.alt}
              width={512}
              height={512}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="scale-[1.06] object-cover"
            />
          </span>
        </span>
      ))}
    </div>
  )
}
