import { MACROS, NUTRIENTS, macroDistribution } from '../lib/nutrition.js'
import { cx, pct } from '../lib/utils.js'
import { Progress, Tooltip } from './ui.jsx'

export function MacroBar({ totals, height = 10, className }) {
  const dist = macroDistribution(totals)
  return (
    <div className={className}>
      <div
        className="flex w-full overflow-hidden rounded-full bg-line/60"
        style={{ height }}
        aria-label="Macro-nutrient energy distribution"
      >
        {dist.hasData ? (
          MACROS.map((macro) => (
            <Tooltip key={macro.key} label={`${macro.label} · ${dist[macro.key]}% of energy`}>
              <span
                className="h-full transition-all duration-500"
                style={{ width: `${dist[macro.key]}%`, backgroundColor: macro.color }}
              />
            </Tooltip>
          ))
        ) : (
          <span className="h-full w-full bg-line/60" />
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        {MACROS.map((macro) => (
          <span key={macro.key} className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: macro.color }} />
            {macro.label}
            <span className="font-bold text-ink">{dist.hasData ? `${dist[macro.key]}%` : '–'}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

export function NutrientGrid({ totals, units = 'g', className, columns = 3 }) {
  return (
    <div
      className={cx(
        'grid gap-x-4 gap-y-3',
        columns === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-3',
        className,
      )}
    >
      {NUTRIENTS.map((nutrient) => (
        <div key={nutrient.key}>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">{nutrient.short}</p>
          <p className="mt-0.5 font-display text-[15px] font-bold text-ink">
            {totals[nutrient.key] ?? 0}
            <span className="ml-0.5 text-[10.5px] font-semibold text-muted">
              {nutrient.key === 'kcal' ? 'kcal' : units}
            </span>
          </p>
        </div>
      ))}
    </div>
  )
}

export function TargetBars({ totals, targets, units = 'g', limitKeys = ['sugar'] }) {
  const rows = [
    { key: 'protein', label: 'Protein', color: '#14532D' },
    { key: 'carbs', label: 'Carbs', color: '#C9A227' },
    { key: 'fat', label: 'Fat', color: '#C4703F' },
    { key: 'fiber', label: 'Fibre', color: '#7C9A4A' },
    { key: 'sugar', label: 'Sugar', color: '#C77C9B' },
  ]
  return (
    <div className="space-y-3.5">
      {rows.map((row) => {
        const value = totals[row.key] || 0
        const target = targets[row.key] || 0
        const isLimit = limitKeys.includes(row.key)
        return (
          <div key={row.key}>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <span className="text-[12px] font-semibold text-ink">
                {row.label}
                {isLimit ? <span className="ml-1 text-[10px] font-medium text-muted">limit</span> : null}
              </span>
              <span className="text-[11.5px] tabular-nums text-muted">
                <span className="font-bold text-ink">{value}</span> / {target} {units}
              </span>
            </div>
            <Progress value={value} max={target} color={row.color} height={7} />
            {!isLimit && target > 0 ? (
              <p className="mt-1 text-[10.5px] text-muted">
                {Math.max(0, Math.round(target - value))} {units} to go · {Math.round(pct(value, target))}%
              </p>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
