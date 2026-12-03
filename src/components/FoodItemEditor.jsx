import { Scale, Trash2 } from 'lucide-react'
import { CATEGORY_ACCENT } from '../data/foods.js'
import { scaleNutrition } from '../lib/nutrition.js'
import { cx, formatGrams } from '../lib/utils.js'
import { Badge, Tooltip } from './ui.jsx'

export default function FoodItemEditor({ item, onChange, onRemove, units = 'g', range }) {
  const nutrition = scaleNutrition(item.per100, item.grams)
  const maxGrams = Math.max(500, Math.ceil((item.grams || 0) * 2))

  return (
    <div className="card p-3.5">
      <div className="flex items-start gap-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
          style={{ backgroundColor: `${CATEGORY_ACCENT[item.category] || '#8A9A5B'}1F` }}
        >
          {item.emoji || '🍽️'}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate font-luxe text-[21px] font-semibold leading-tight text-forest sm:text-[23px]">
              {item.name}
            </p>
            {typeof item.confidence === 'number' ? (
              <Tooltip label={`Detection confidence from the model on this image: ${item.confidence}%`}>
                <span className="cursor-help rounded-full bg-sand px-1.5 py-0.5 text-[10px] font-semibold text-muted">
                  {item.confidence}% conf.
                </span>
              </Tooltip>
            ) : null}
            {item.source === 'manual' ? <Badge tone="outline">Added manually</Badge> : null}
            {item.source === 'corrected' ? <Badge tone="outline">Corrected</Badge> : null}
          </div>
          <p className="mt-0.5 text-[12px] text-muted">
            {item.category} · {item.per100.kcal} kcal per 100 g
            {range ? ` · estimated ${range.low}–${range.high} g` : ''}
          </p>
        </div>
        {onRemove ? (
          <button
            onClick={onRemove}
            aria-label={`Remove ${item.name}`}
            className="rounded-lg p-1.5 text-muted transition hover:bg-[#FBEDEA] hover:text-[#A33A2B] focus-ring"
          >
            <Trash2 size={15} />
          </button>
        ) : null}
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div className="relative w-[118px] shrink-0">
          <input
            type="number"
            min={1}
            step={5}
            value={item.grams}
            onChange={(e) => {
              const next = Number(e.target.value)
              onChange({ ...item, grams: Number.isFinite(next) && next > 0 ? next : 1 })
            }}
            aria-label={`Portion weight for ${item.name}`}
            className="field h-9 pr-8 text-[13px] font-semibold"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-muted">
            {units}
          </span>
        </div>
        <input
          type="range"
          min={5}
          max={maxGrams}
          step={5}
          value={Math.min(item.grams, maxGrams)}
          onChange={(e) => onChange({ ...item, grams: Number(e.target.value) })}
          aria-label={`Adjust portion slider for ${item.name}`}
          className="h-1.5 w-full"
        />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-y-2 border-t border-line/70 pt-2.5 sm:grid-cols-6 sm:gap-y-0">
        <Metric label="kcal" value={nutrition.kcal} emphasis />
        <Metric label="Protein" value={`${nutrition.protein}g`} />
        <Metric label="Carbs" value={`${nutrition.carbs}g`} />
        <Metric label="Fat" value={`${nutrition.fat}g`} />
        <Metric label="Fibre" value={`${nutrition.fiber}g`} />
        <Metric label="Sugar" value={`${nutrition.sugar}g`} />
      </div>
      {units === 'oz' ? (
        <p className="mt-2 flex items-center gap-1 text-[10.5px] text-muted">
          <Scale size={11} /> {formatGrams(item.grams, 'oz')} · nutrition always calculated from grams
        </p>
      ) : null}
    </div>
  )
}

function Metric({ label, value, emphasis }) {
  return (
    <div className={cx('text-center sm:text-left')}>
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">{label}</p>
      <p className={cx('text-[21px] font-bold leading-none tabular-nums', emphasis ? 'text-forest' : 'text-ink')}>
        {value}
      </p>
    </div>
  )
}
