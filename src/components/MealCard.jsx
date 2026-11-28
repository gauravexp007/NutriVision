import { Link } from 'react-router-dom'
import { Clock3, UtensilsCrossed } from 'lucide-react'
import { sumNutrition } from '../lib/nutrition.js'
import { cx, formatTime } from '../lib/utils.js'
import { Badge } from './ui.jsx'

export const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snacks']

export function MealThumb({ meal, size = 56, className }) {
  if (meal.imageDataUrl) {
    return (
      <img
        src={meal.imageDataUrl}
        alt=""
        className={cx('shrink-0 rounded-xl object-cover', className)}
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <div
      className={cx(
        'flex shrink-0 items-center justify-center rounded-xl bg-sand text-moss',
        className,
      )}
      style={{ width: size, height: size }}
    >
      <UtensilsCrossed size={Math.round(size / 2.8)} strokeWidth={1.7} />
    </div>
  )
}

export default function MealCard({ meal, onClick, action, compact = false }) {
  const totals = sumNutrition(meal.items)
  const itemNames = meal.items.map((i) => i.name).join(', ')
  const content = (
    <div className={cx('flex items-center gap-3.5', compact ? 'py-3' : '')}>
      <MealThumb meal={meal} size={compact ? 46 : 58} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-[13.5px] font-bold text-ink">{meal.name}</p>
          {meal.isSample ? <Badge tone="outline">Sample</Badge> : null}
        </div>
        <p className="mt-0.5 truncate text-[11.5px] text-muted">{itemNames || 'No items'}</p>
        <p className="mt-1 flex items-center gap-2 overflow-hidden text-[10.5px] font-semibold uppercase tracking-wide text-muted">
          <span className="truncate">{meal.mealType}</span>
          <span className="flex shrink-0 items-center gap-1 whitespace-nowrap">
            <Clock3 size={10} /> {formatTime(meal.createdAt)}
          </span>
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="font-display text-[18px] font-extrabold tabular-nums text-forest">{totals.kcal}</p>
        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">kcal</p>
      </div>
    </div>
  )

  if (onClick) {
    return (
      <button
        onClick={onClick}
        className="w-full rounded-xl px-1 text-left transition hover:bg-sand/50 focus-ring"
      >
        {content}
      </button>
    )
  }

  if (action) {
    return (
      <div className="flex items-center gap-2 rounded-xl px-1 transition hover:bg-sand/40">
        <Link to={action} className="min-w-0 flex-1">
          {content}
        </Link>
      </div>
    )
  }

  return content
}
