import { Check, Loader2, Minus, X } from 'lucide-react'

/**
 * The scan's pipeline, shown while it runs so a slow web lookup does not look
 * like a frozen page. Each stage reports its own state: running, done, failed,
 * skipped (nothing to do) or still waiting.
 */

const STATES = {
  done: { label: 'done', tone: 'text-forest', ring: 'bg-limeSoft text-forest', icon: Check },
  running: { label: 'working', tone: 'text-moss', ring: 'bg-white text-moss', icon: Loader2 },
  failed: { label: 'unavailable', tone: 'text-[#8A6417]', ring: 'bg-[#FBF0D8] text-[#8A6417]', icon: X },
  skipped: { label: 'skipped', tone: 'text-muted', ring: 'bg-sand text-muted', icon: Minus },
  waiting: { label: 'waiting', tone: 'text-muted', ring: 'bg-sand text-muted', icon: null },
}

export default function ProcessingSteps({ steps = [], title, subtitle, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-line bg-white px-4 py-3.5 ${className}`}
      role="status"
      aria-live="polite"
    >
      {title ? <p className="text-[13px] font-bold text-ink">{title}</p> : null}
      {subtitle ? <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{subtitle}</p> : null}
      <ol className={title ? 'mt-3 space-y-2' : 'space-y-2'}>
        {steps.map((step) => {
          const state = STATES[step.state] || STATES.waiting
          const Icon = state.icon
          return (
            <li key={step.key} className="flex items-center gap-2.5">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${state.ring}`}
                aria-hidden="true"
              >
                {Icon ? (
                  <Icon
                    size={13}
                    className={step.state === 'running' ? 'animate-spin' : undefined}
                    strokeWidth={2.4}
                  />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-muted/50" />
                )}
              </span>
              <span className={`min-w-0 flex-1 text-[12.5px] ${step.state === 'waiting' ? 'text-muted' : 'text-ink'} ${step.state === 'running' ? 'font-semibold' : ''}`}>
                {step.label}
                {step.detail ? <span className="ml-1.5 text-[11.5px] font-normal text-muted">{step.detail}</span> : null}
              </span>
              <span className={`shrink-0 text-[10.5px] font-bold uppercase tracking-[0.1em] ${state.tone}`}>
                {state.label}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
