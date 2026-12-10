import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useLenis } from 'lenis/react'
import { Info, X } from 'lucide-react'
import { cx } from '../lib/utils.js'
import { useMagnetic } from '../lib/effects.js'

export function Card({ className, children, ...rest }) {
  return (
    <div className={cx('card', className)} {...rest}>
      {children}
    </div>
  )
}

/**
 * A stacked luxury mount: parchment bezel, gilt hairline and corner brackets
 * around whatever sits inside it.
 */
export function LuxeFrame({ children, className, corners = true }) {
  return (
    <div className={cx('luxe-frame', className)}>
      {corners ? (
        <>
          <span className="luxe-corner luxe-corner-tl" aria-hidden="true" />
          <span className="luxe-corner luxe-corner-tr" aria-hidden="true" />
          <span className="luxe-corner luxe-corner-bl" aria-hidden="true" />
          <span className="luxe-corner luxe-corner-br" aria-hidden="true" />
        </>
      ) : null}
      {children}
    </div>
  )
}

/** Editorial page heading: gilt eyebrow, serif headline and one italic accent word. */
export function LuxeHeading({ eyebrow, title, accent, subtitle, children, className }) {
  return (
    <div className={cx('min-w-0', className)}>
      {eyebrow ? <p className="luxe-eyebrow">{eyebrow}</p> : null}
      <h1 className="luxe-title mt-2 text-[30px] text-ink sm:text-[38px]">
        {title}
        {accent ? (
          <>
            {' '}
            <em>{accent}</em>
          </>
        ) : null}
      </h1>
      {subtitle ? (
        <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">{subtitle}</p>
      ) : null}
      {children}
    </div>
  )
}

const VARIANTS = {
  primary: 'bg-forest text-cream hover:bg-[#0f4224] active:bg-[#0c371d] shadow-sm',
  lime: 'bg-lime text-forest hover:bg-[#b2e269] font-bold',
  secondary: 'bg-white text-ink border border-line hover:border-moss/40 hover:bg-sand/60',
  ghost: 'text-ink hover:bg-sand/70',
  danger: 'bg-white text-[#A33A2B] border border-[#E7C7C1] hover:bg-[#FCF1EF]',
  subtle: 'bg-sand text-ink hover:bg-line',
}

const SIZES = {
  sm: 'h-9 px-3 text-[13px] gap-1.5 rounded-lg',
  md: 'h-11 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-5 text-[15px] gap-2 rounded-xl',
  icon: 'h-9 w-9 rounded-lg justify-center',
}

export function buttonStyles(variant = 'primary', size = 'md', className) {
  return cx(
    'inline-flex items-center justify-center font-semibold fx-press transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-out disabled:cursor-not-allowed disabled:opacity-45 focus-ring',
    VARIANTS[variant],
    SIZES[size],
    className,
  )
}

/**
 * A button label that rises out of its own line while a second copy follows it
 * up on hover, so the words move instead of the whole button shifting.
 */
export function LiftLabel({ children, className }) {
  return (
    <span className={cx('lift-label', className)}>
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </span>
  )
}

/**
 * `magnetic` lets the button lean toward the pointer. Use it on the primary
 * action of a screen only — the effect reads as noise on several controls.
 */
export function Button({ variant = 'primary', size = 'md', className, children, magnetic = false, ...rest }) {
  const magnetRef = useMagnetic()
  return (
    <button
      ref={magnetic ? magnetRef : undefined}
      className={buttonStyles(variant, size, className)}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Badge({ children, tone = 'sand', className }) {
  const tones = {
    sand: 'bg-sand text-ink/80',
    lime: 'bg-limeSoft text-forest',
    green: 'bg-forest/10 text-forest',
    clay: 'bg-[#F7E8DC] text-clay',
    danger: 'bg-[#FBEDEA] text-[#A33A2B]',
    outline: 'border border-line text-muted',
  }
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Progress({ value, max, color = '#14532D', className, height = 8 }) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  const over = max > 0 && value > max
  return (
    <div
      className={cx('w-full overflow-hidden rounded-full bg-line/70', className)}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={Math.round(max)}
    >
      <div
        className="h-full rounded-full transition-all duration-500 ease-out"
        style={{ width: `${ratio * 100}%`, backgroundColor: over ? '#C4703F' : color }}
      />
    </div>
  )
}

export function Ring({
  value = 0,
  max = 100,
  size = 132,
  stroke = 11,
  color = '#14532D',
  track = '#EDE8DB',
  children,
}) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  )
}

export function Tooltip({ label, children, side = 'top' }) {
  const positions = {
    top: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
    bottom: 'top-full left-1/2 mt-2 -translate-x-1/2',
    left: 'right-full top-1/2 mr-2 -translate-y-1/2',
  }
  return (
    <span className="group relative inline-flex">
      {children}
      <span
        role="tooltip"
        className={cx(
          'pointer-events-none absolute z-30 w-max max-w-[240px] rounded-lg bg-ink px-2.5 py-1.5 text-[11px] font-medium leading-snug text-cream opacity-0 shadow-lift transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100',
          positions[side],
        )}
      >
        {label}
      </span>
    </span>
  )
}

export function InfoHint({ label }) {
  return (
    <Tooltip label={label}>
      <button
        type="button"
        aria-label={label}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted transition hover:text-forest focus-ring"
      >
        <Info size={13} />
      </button>
    </Tooltip>
  )
}

export function SectionHeading({ title, subtitle, action, className }) {
  return (
    <div className={cx('flex flex-wrap items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cx('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      {Icon ? (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-sand text-moss">
          <Icon size={22} strokeWidth={1.7} />
        </div>
      ) : null}
      <p className="text-[15px] font-bold text-ink">{title}</p>
      {description ? <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function Skeleton({ className }) {
  return <div className={cx('skeleton rounded-xl', className)} />
}

export function Modal({ open, onClose, title, description, children, footer, maxWidth = 'max-w-lg' }) {
  const lenis = useLenis()

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    // Smooth scrolling is paused while the dialog is open so the wheel stays
    // inside the dialog instead of scrolling the page behind it.
    lenis?.stop()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      lenis?.start()
    }
  }, [open, onClose, lenis])

  if (!open) return null
  // Portalled to <body> so the dialog is positioned against the viewport.
  // Anything rendered inside the page wrapper is affected by that wrapper's
  // page transition (a transform), which would anchor the dialog to the page
  // content instead of the window.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div
        className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          'relative z-10 w-full animate-fade-up rounded-t-3xl bg-cream shadow-lift sm:rounded-2xl',
          maxWidth,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-ink">{title}</h3>
            {description ? <p className="mt-0.5 text-[12.5px] text-muted">{description}</p> : null}
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-muted transition hover:bg-sand hover:text-ink focus-ring"
          >
            <X size={18} />
          </button>
        </div>
        <div data-lenis-prevent className="max-h-[70vh] overflow-y-auto scroll-thin px-5 py-4">
          {children}
        </div>
        {footer ? <div className="border-t border-line px-5 py-4">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel, danger = true }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      maxWidth="max-w-sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            className={danger ? 'bg-[#A33A2B] hover:bg-[#8d3123] text-white' : ''}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="text-[13.5px] leading-relaxed text-muted">{message}</p>
    </Modal>
  )
}

export function Disclaimer({ className, compact = false }) {
  return (
    <div
      className={cx(
        'rounded-xl border border-line bg-sand/50 px-4 py-3 text-[12px] leading-relaxed text-muted',
        className,
      )}
    >
      <p className="font-semibold text-ink/80">Estimates, not measurements</p>
      <p className="mt-1">
        Recognised foods, portions and nutrition values are approximations. A single webcam frame has no
        depth or scale reference, so weights are inferred from how much of the frame the food occupies and
        may differ from the real plate by a wide margin. Nutrition values are generic per-100 g reference
        figures, not a lab analysis. Always review and adjust portions before relying on the numbers.
        {compact ? '' : ' NutriVision is not a medical device and does not provide medical or dietary advice.'}
      </p>
    </div>
  )
}
