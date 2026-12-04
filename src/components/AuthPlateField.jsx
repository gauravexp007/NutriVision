/**
 * Animated plate for the sign-in panel.
 *
 * The motif is the product itself: a plate under a scanning ring, with a few
 * foods sitting on it and drifting, exactly what a scan is meant to pick out.
 * It is decorative only — `aria-hidden` and pointer-events off — and it stops
 * moving entirely when the visitor asks for reduced motion.
 */

// Each food sits where it would on a real plate: one at the centre and three
// around it, with its own delay so they never bob in step.
const FOODS = [
  { emoji: '🥗', left: '42%', top: '38%', size: 40, delay: '0s' },
  { emoji: '🍅', left: '20%', top: '57%', size: 30, delay: '0.8s' },
  { emoji: '🥑', left: '62%', top: '58%', size: 32, delay: '1.6s' },
  { emoji: '🥦', left: '47%', top: '64%', size: 28, delay: '2.3s' },
]

const KEYFRAMES = `
@keyframes auth-plate-spin { to { transform: rotate(360deg); } }
@keyframes auth-plate-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(190, 235, 122, 0.28); }
  50% { box-shadow: 0 0 0 28px rgba(190, 235, 122, 0); }
}
@keyframes auth-plate-float {
  0%, 100% { transform: translateY(-5px); }
  50% { transform: translateY(5px); }
}
@keyframes auth-plate-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.25; }
}
.auth-plate-ring,
.auth-plate-sweep,
.auth-plate-dish,
.auth-plate-chip,
.auth-plate-tag,
.auth-plate-tag i { will-change: transform; }
.auth-plate-ring {
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  border: 1px dashed rgba(190, 235, 122, 0.32);
  animation: auth-plate-spin 34s linear infinite;
}
.auth-plate-ring--inner {
  inset: 26px;
  border-style: solid;
  border-color: rgba(250, 248, 242, 0.12);
  animation-duration: 52s;
  animation-direction: reverse;
}
.auth-plate-sweep {
  position: absolute;
  inset: 16px;
  border-radius: 9999px;
  border: 2px solid transparent;
  border-top-color: rgba(190, 235, 122, 0.7);
  border-right-color: rgba(190, 235, 122, 0.22);
  filter: drop-shadow(0 0 14px rgba(190, 235, 122, 0.3));
  animation: auth-plate-spin 7.5s linear infinite;
}
.auth-plate-dish {
  position: absolute;
  inset: 72px;
  border-radius: 9999px;
  border: 1px solid rgba(250, 248, 242, 0.16);
  background: radial-gradient(
    circle at 34% 28%,
    rgba(190, 235, 122, 0.2),
    rgba(250, 248, 242, 0.06) 58%,
    rgba(16, 23, 19, 0) 76%
  );
  animation: auth-plate-pulse 4.6s ease-in-out infinite;
}
.auth-plate-chip {
  position: absolute;
  display: grid;
  place-items: center;
  border-radius: 14px;
  border: 1px solid rgba(190, 235, 122, 0.28);
  background: rgba(20, 83, 45, 0.55);
  box-shadow: 0 14px 30px -18px rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(6px);
  animation: auth-plate-float 6.5s ease-in-out infinite;
}
.auth-plate-tag {
  position: absolute;
  bottom: 6px;
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  border-radius: 9999px;
  border: 1px solid rgba(190, 235, 122, 0.28);
  background: rgba(16, 23, 19, 0.55);
  padding: 5px 11px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(232, 246, 207, 0.85);
  backdrop-filter: blur(6px);
}
.auth-plate-tag i {
  height: 5px;
  width: 5px;
  border-radius: 9999px;
  background: #beeb7a;
  animation: auth-plate-blink 1.8s ease-in-out infinite;
}
@media (prefers-reduced-motion: reduce) {
  .auth-plate-ring,
  .auth-plate-sweep,
  .auth-plate-dish,
  .auth-plate-chip,
  .auth-plate-tag i {
    animation: none;
  }
}
`

export default function AuthPlateField() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -right-24 top-1/2 h-[300px] w-[300px] -translate-y-1/2 select-none opacity-90 sm:h-[340px] sm:w-[340px] xl:-right-14"
    >
      <style>{KEYFRAMES}</style>
      <div className="relative h-full w-full">
        <span className="auth-plate-ring" />
        <span className="auth-plate-ring auth-plate-ring--inner" />
        <span className="auth-plate-sweep" />
        <span className="auth-plate-dish" />
        {FOODS.map((food) => (
          <span
            key={food.emoji}
            className="auth-plate-chip"
            style={{
              left: food.left,
              top: food.top,
              height: food.size,
              width: food.size,
              fontSize: food.size * 0.5,
              animationDelay: food.delay,
            }}
          >
            {food.emoji}
          </span>
        ))}
        <span className="auth-plate-tag">
          <i /> Reading plate
        </span>
      </div>
    </div>
  )
}
