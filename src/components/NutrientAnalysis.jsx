import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Beef, Candy, Droplet, Flame, Leaf, Wheat } from 'lucide-react'
import { sumNutrition } from '../lib/nutrition.js'
import { cx, lastNDays, pct } from '../lib/utils.js'
import { useApp } from '../store/AppContext.jsx'

const PERIODS = [
  { key: 'today', label: 'Today', days: 1 },
  { key: 'week', label: 'Weekly', days: 7 },
  { key: 'month', label: 'Monthly', days: 30 },
]

// Order follows the question the dashboard answers: energy first, then the
// macros people track, then the two values that are limits rather than goals.
const METRICS = [
  { key: 'kcal', label: 'Calories', unit: 'kcal', icon: Flame, color: '#14532D' },
  { key: 'carbs', label: 'Carbohydrate', unit: 'g', icon: Wheat, color: '#C9A227' },
  { key: 'protein', label: 'Protein', unit: 'g', icon: Beef, color: '#3D7A58' },
  { key: 'fat', label: 'Fat', unit: 'g', icon: Droplet, color: '#C4703F' },
  { key: 'fiber', label: 'Fibre', unit: 'g', icon: Leaf, color: '#7C9A4A' },
  { key: 'sugar', label: 'Sugar', unit: 'g', icon: Candy, color: '#C77C9B', limit: true },
]

const NOT_TRACKED = ['Water', 'Sodium', 'Vitamin C', 'Potassium', 'Iron', 'Calcium']

function formatValue(value, unit) {
  if (unit === 'kcal') return Math.round(value)
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? rounded : rounded.toFixed(1)
}

function Tile({ metric, value, total, target, units, period, loggedDays }) {
  const { key, label, unit, icon: Icon, color, limit } = metric
  const ratio = target > 0 ? Math.min(1, Math.max(0, value / target)) : 0
  const percent = Math.round(pct(value, target))
  const overLimit = limit && target > 0 && value > target
  const shownUnit = unit === 'kcal' ? 'kcal' : units
  const remaining = Math.max(0, Math.round(target - value))

  return (
    <article className="neu neu-tile rounded-2xl p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <span
            className="neu-sm flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
            style={{ color }}
          >
            <Icon size={13} strokeWidth={2.1} />
          </span>
          <span className="truncate text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted">
            {label}
          </span>
        </span>
        <span
          className="shrink-0 text-[12.5px] font-bold tabular-nums"
          style={{ color: overLimit ? '#C4703F' : '#3D7A58' }}
        >
          {percent}%
        </span>
      </div>

      <p className="mt-3 font-display text-[28px] font-extrabold leading-none tabular-nums text-ink">
        {formatValue(value, unit)}
        <span className="ml-1 text-[12px] font-semibold text-muted">{shownUnit}</span>
      </p>
      <p className="mt-1.5 text-[11px] text-muted">
        {period === 'today'
          ? 'consumed today'
          : `per logged day · ${loggedDays} of ${period === 'week' ? 7 : 30} days`}
      </p>

      <div className="neu-inset mt-3 h-2.5 w-full overflow-hidden rounded-full">
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-out"
          style={{
            width: `${Math.max(ratio > 0 ? 3 : 0, ratio * 100)}%`,
            backgroundColor: overLimit ? '#C4703F' : color,
          }}
        />
      </div>

      <div className="mt-2 flex items-baseline justify-between gap-2 text-[10.5px] text-muted">
        <span>
          {limit ? 'limit' : 'goal'} {target} {shownUnit}
        </span>
        <span className="tabular-nums">
          {period === 'today'
            ? overLimit
              ? `+${Math.round(value - target)} over`
              : `${remaining} to go`
            : `${formatValue(total, unit)} ${shownUnit} total`}
        </span>
      </div>
    </article>
  )
}

export default function NutrientAnalysis() {
  const { meals, profile } = useApp()
  const [periodKey, setPeriodKey] = useState('today')
  const period = PERIODS.find((p) => p.key === periodKey) || PERIODS[0]
  const targets = profile.targets
  const units = profile.units === 'oz' ? 'oz' : 'g'

  const days = useMemo(() => lastNDays(period.days), [period.days])

  const { totals, loggedDays } = useMemo(() => {
    const inRange = meals.filter((meal) => days.includes(meal.dateKey))
    return {
      totals: sumNutrition(inRange.flatMap((meal) => meal.items || [])),
      loggedDays: new Set(inRange.map((meal) => meal.dateKey)).size,
    }
  }, [meals, days])

  const divisor = period.days === 1 ? 1 : Math.max(1, loggedDays)

  return (
    <section className="neu rounded-3xl p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="label">Nutrient analysis</p>
          <h2 className="mt-1 text-[18px] font-extrabold leading-tight text-ink sm:text-[20px]">
            {period.days === 1
              ? 'What you’ve consumed today'
              : `What you’ve consumed this ${period.days === 7 ? 'week' : 'month'}`}
          </h2>
          <p className="mt-1 text-[12px] leading-relaxed text-muted">
            {loggedDays === 0
              ? 'Nothing logged in this period yet — scan a meal to fill these in.'
              : period.days === 1
                ? 'Totals from the meals you saved today, against your daily targets.'
                : `Daily averages from ${loggedDays} logged day${loggedDays === 1 ? '' : 's'} in the last ${period.days} days.`}
          </p>
        </div>

        <div
          role="group"
          aria-label="Choose analysis period"
          className="neu-inset flex shrink-0 rounded-2xl p-1"
        >
          {PERIODS.map((p) => {
            const active = p.key === periodKey
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setPeriodKey(p.key)}
                aria-pressed={active}
                className={cx(
                  'rounded-xl px-3 py-1.5 text-[12px] font-semibold transition-all duration-200 focus-ring',
                  active
                    ? 'bg-[#FBF8F1] text-forest shadow-[-3px_-3px_7px_rgba(255,255,255,0.95),3px_4px_9px_rgba(30,36,33,0.12)]'
                    : 'text-muted hover:text-ink',
                )}
              >
                {p.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
        {METRICS.map((metric) => (
          <Tile
            key={metric.key}
            metric={metric}
            value={totals[metric.key] / divisor}
            total={totals[metric.key]}
            target={targets[metric.key] || 0}
            units={units}
            period={period.key}
            loggedDays={loggedDays}
          />
        ))}
      </div>

      <div className="neu-inset mt-4 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12px] font-bold text-ink">Micronutrients</p>
          <Link
            to="/analytics"
            className="flex items-center gap-1 rounded text-[11px] font-bold text-moss transition hover:text-forest focus-ring"
          >
            Full analytics <ArrowUpRight size={12} />
          </Link>
        </div>
        <p className="mt-1 max-w-xl text-[11.5px] leading-relaxed text-muted">
          Your meal records currently cover energy and macronutrients. Water, sodium, vitamins and minerals
          aren’t part of the nutrition reference data yet, so they are shown as untracked rather than guessed.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {NOT_TRACKED.map((item) => (
            <span
              key={item}
              className="neu-sm rounded-full px-2.5 py-1 text-[10.5px] font-semibold text-muted"
            >
              {item} · not tracked
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
