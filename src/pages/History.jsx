import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarRange, Plus, Search, Trash2, UtensilsCrossed } from 'lucide-react'
import FoodItemEditor from '../components/FoodItemEditor.jsx'
import FoodSearchDialog from '../components/FoodSearchDialog.jsx'
import MealCard, { MEAL_TYPES, MealThumb } from '../components/MealCard.jsx'
import { MacroBar } from '../components/NutritionPanel.jsx'
import { Badge, Button, Card, ConfirmDialog, EmptyState, Modal, SectionHeading } from '../components/ui.jsx'
import { sumNutrition } from '../lib/nutrition.js'
import { ingredientsFor, withIngredients } from '../lib/ingredients.js'
import { cx, dateKey, formatDay, formatTime, lastNDays, uid } from '../lib/utils.js'
import { useApp } from '../store/AppContext.jsx'

const RANGES = [
  { key: 'all', label: 'All time' },
  { key: 'today', label: 'Today' },
  { key: '7', label: 'Last 7 days' },
  { key: '30', label: 'Last 30 days' },
]

export default function HistoryPage() {
  const { meals, updateMeal, deleteMeal, profile } = useApp()
  const [query, setQuery] = useState('')
  const [range, setRange] = useState('all')
  const [type, setType] = useState('All')
  const [draft, setDraft] = useState(null)
  const [confirmId, setConfirmId] = useState(null)
  const [addOpen, setAddOpen] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const allowed = range === 'all' ? null : new Set(range === 'today' ? [dateKey()] : lastNDays(Number(range)))
    return meals
      .filter((meal) => {
        if (allowed && !allowed.has(meal.dateKey)) return false
        if (type !== 'All' && meal.mealType !== type) return false
        if (!q) return true
        return (
          meal.name.toLowerCase().includes(q) ||
          meal.mealType.toLowerCase().includes(q) ||
          meal.items.some((item) => item.name.toLowerCase().includes(q))
        )
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }, [meals, query, range, type])

  const grouped = useMemo(() => {
    const map = new Map()
    for (const meal of filtered) {
      const list = map.get(meal.dateKey) || []
      list.push(meal)
      map.set(meal.dateKey, list)
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1))
  }, [filtered])

  const openMeal = (meal) => setDraft({ ...meal, items: meal.items.map((i) => ({ ...i })) })
  const draftTotals = draft ? sumNutrition(draft.items) : null

  const saveDraft = () => {
    if (!draft) return
    updateMeal(draft.id, {
      name: draft.name.trim() || 'Meal',
      mealType: draft.mealType,
      items: draft.items.map(withIngredients),
    })
    setDraft(null)
  }

  const addItemToDraft = (food) => {
    setDraft((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        withIngredients({
          id: uid(),
          foodId: food.id,
          name: food.name,
          category: food.category,
          emoji: food.emoji,
          grams: food.serving,
          per100: food.per100,
          confidence: null,
          source: 'manual',
        }),
      ],
    }))
    setAddOpen(false)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="luxe-eyebrow">The archive</p>
          <h1 className="luxe-title mt-2 text-[30px] text-ink sm:text-[38px]">
            {meals.length} meal{meals.length === 1 ? '' : 's'} <em>saved</em>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Every analysis you save, with the original photo, detected foods, ingredients and totals.
          </p>
        </div>
        <Link to="/scan">
          <Button>
            <Plus size={16} /> New analysis
          </Button>
        </Link>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search meals or foods…"
              className="field h-10 pl-10 text-[13px]"
              aria-label="Search meals"
            />
          </div>
          <div className="relative">
            <CalendarRange
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="field h-10 appearance-none pl-9 text-[13px] font-medium"
              aria-label="Filter by date"
            >
              {RANGES.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="field h-10 text-[13px] font-medium"
            aria-label="Filter by meal type"
          >
            {['All', ...MEAL_TYPES].map((t) => (
              <option key={t} value={t}>
                {t === 'All' ? 'All meals' : t}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <p className="text-[11px] text-muted">
            {filtered.length} result{filtered.length === 1 ? '' : 's'}
          </p>
          {(query || range !== 'all' || type !== 'All') && (
            <button
              onClick={() => {
                setQuery('')
                setRange('all')
                setType('All')
              }}
              className="text-[11px] font-bold text-moss hover:text-forest focus-ring rounded"
            >
              Clear filters
            </button>
          )}
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={meals.length ? Search : UtensilsCrossed}
            title={meals.length ? 'No meals match those filters' : 'No saved meals yet'}
            description={
              meals.length
                ? 'Try a different search term, a wider date range or another meal type.'
                : 'Scan a meal and save it — it will appear here with its photo and nutrition totals.'
            }
            action={
              meals.length ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery('')
                    setRange('all')
                    setType('All')
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Link to="/scan">
                  <Button>Scan your first meal</Button>
                </Link>
              )
            }
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {grouped.map(([day, dayMeals]) => {
            const dayTotals = sumNutrition(dayMeals.flatMap((m) => m.items))
            return (
              <section key={day}>
                <div className="mb-2 flex items-baseline justify-between px-1">
                  <h2 className="text-[13px] font-extrabold uppercase tracking-[0.1em] text-ink">{formatDay(day)}</h2>
                  <p className="text-[11.5px] text-muted">
                    {dayMeals.length} meal{dayMeals.length === 1 ? '' : 's'} ·{' '}
                    <span className="font-bold text-forest">{dayTotals.kcal} kcal</span>
                  </p>
                </div>
                <div className="space-y-2">
                  {dayMeals.map((meal) => {
                    const totals = sumNutrition(meal.items)
                    return (
                      <Card key={meal.id} className="border-l-2 border-l-gilt/40 p-3.5 transition hover:shadow-lift">
                        <div className="flex items-start gap-3.5">
                          <button onClick={() => openMeal(meal)} className="shrink-0 focus-ring rounded-xl">
                            <MealThumb meal={meal} size={64} />
                          </button>
                          <button onClick={() => openMeal(meal)} className="min-w-0 flex-1 text-left focus-ring rounded">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-[14px] font-bold text-ink">{meal.name}</p>
                              {meal.isSample ? <Badge tone="outline">Sample</Badge> : null}
                            </div>
                            <p className="mt-0.5 line-clamp-1 text-[11.5px] text-muted">
                              {meal.items.map((i) => `${i.name} ${i.grams}g`).join(' · ')}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <Badge tone="green">{meal.mealType}</Badge>
                              <span className="text-[10.5px] font-medium text-muted">{formatTime(meal.createdAt)}</span>
                            </div>
                          </button>
                          <div className="shrink-0 text-right">
                            <p className="font-display text-[16px] font-extrabold text-forest">{totals.kcal}</p>
                            <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted">kcal</p>
                            <p className="mt-1 hidden text-[10px] text-muted sm:block">
                              P {totals.protein} · C {totals.carbs} · F {totals.fat}
                            </p>
                          </div>
                          <button
                            onClick={() => setConfirmId(meal.id)}
                            aria-label={`Delete ${meal.name}`}
                            className="rounded-lg p-1.5 text-muted transition hover:bg-[#FBEDEA] hover:text-[#A33A2B] focus-ring"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </Card>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      )}

      <Modal
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title={draft ? draft.name : 'Meal'}
        description={draft ? `${draft.mealType} · ${formatDay(draft.dateKey)}` : ''}
        maxWidth="max-w-2xl"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="danger" size="sm" onClick={() => setConfirmId(draft.id)}>
              <Trash2 size={14} /> Delete meal
            </Button>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button onClick={saveDraft}>Save changes</Button>
            </div>
          </div>
        }
      >
        {draft ? (
          <div className="space-y-4">
            {draft.imageDataUrl ? (
              <img
                src={draft.imageDataUrl}
                alt={`Meal: ${draft.name}`}
                className="max-h-56 w-full rounded-xl object-cover"
              />
            ) : (
              <div className="rounded-xl bg-sand/60 px-4 py-6 text-center text-[12px] text-muted">
                No photo saved for this meal.
              </div>
            )}

            <div className="grid gap-3">
              <div>
                <label htmlFor="edit-meal-name" className="label mb-1.5 block">
                  Meal name
                </label>
                <input
                  id="edit-meal-name"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="field"
                />
              </div>
              <div>
                <span className="label mb-1.5 block">Meal type</span>
                <div className="flex flex-wrap gap-1 rounded-xl bg-sand p-1">
                  {MEAL_TYPES.map((t) => (
                    <button
                      key={t}
                      onClick={() => setDraft({ ...draft, mealType: t })}
                      className={cx(
                        'rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold transition',
                        draft.mealType === t ? 'bg-white text-forest shadow-sm' : 'text-muted hover:text-ink',
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-sand/50 p-3.5">
              <div className="flex items-end justify-between">
                <p className="font-display text-[24px] font-extrabold leading-none text-forest">
                  {draftTotals.kcal}
                  <span className="ml-1 text-[12px] font-bold text-muted">kcal</span>
                </p>
                <p className="text-right text-[11px] text-muted">
                  {draftTotals.protein}g protein · {draftTotals.carbs}g carbs · {draftTotals.fat}g fat
                </p>
              </div>
              <MacroBar totals={draftTotals} className="mt-3" />
            </div>

            <div className="space-y-2.5">
              {draft.items.map((item) => (
                <div key={item.id}>
                  <FoodItemEditor
                    item={item}
                    units={profile.units}
                    onChange={(next) =>
                      setDraft((prev) => ({
                        ...prev,
                        items: prev.items.map((i) => (i.id === next.id ? next : i)),
                      }))
                    }
                    onRemove={() =>
                      setDraft((prev) => ({ ...prev, items: prev.items.filter((i) => i.id !== item.id) }))
                    }
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1.5 pl-1">
                    {ingredientsFor(item.foodId, item.grams, item.name).map((ingredient) => (
                      <span key={ingredient.name} className="luxe-chip">
                        {ingredient.name}
                        <span>{ingredient.grams} g</span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              <Button variant="secondary" size="sm" onClick={() => setAddOpen(true)}>
                <Plus size={14} /> Add food item
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <FoodSearchDialog open={addOpen} onClose={() => setAddOpen(false)} onSelect={addItemToDraft} />

      <ConfirmDialog
        open={Boolean(confirmId)}
        title="Delete this meal?"
        message="The meal, its photo and its nutrition entries will be removed from your history. This cannot be undone."
        confirmLabel="Delete meal"
        onCancel={() => setConfirmId(null)}
        onConfirm={() => {
          deleteMeal(confirmId)
          setConfirmId(null)
          setDraft(null)
        }}
      />
    </div>
  )
}
