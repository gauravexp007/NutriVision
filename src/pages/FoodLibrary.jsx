import { useMemo, useState } from 'react'
import { Search, Sparkles, UtensilsCrossed } from 'lucide-react'
import { CATEGORY_ACCENT, FOODS } from '../data/foods.js'
import { INGREDIENT_SOURCE_NOTE } from '../data/dishIngredients.js'
import { allergensFor, ingredientsFor } from '../lib/ingredients.js'
import { microFor } from '../lib/micronutrients.js'
import { Badge, Button, Card, LuxeHeading, SectionHeading } from '../components/ui.jsx'
import { cx } from '../lib/utils.js'

/**
 * Food library: the whole nutrition reference table, browsable by category and
 * searchable, with an interactive analysis panel for whichever food is picked.
 *
 * The numbers shown are the recorded per-100 g values scaled to the portion
 * slider, so the panel behaves like a plate rather than a static label. Nothing
 * here is a new measurement: it is the same USDA-derived reference data the
 * scanner uses, shown at whatever weight you choose.
 */

const GROUPS = [
  { key: 'All', label: 'All foods' },
  { key: 'Fruit', label: 'Fruits' },
  { key: 'Vegetable', label: 'Vegetables' },
  { key: 'Dishes', label: 'Dishes' },
  { key: 'Fast food', label: 'Fast food' },
  { key: 'Desserts', label: 'Desserts' },
  { key: 'Protein', label: 'Protein' },
  { key: 'Grains', label: 'Grains' },
  { key: 'Dairy', label: 'Dairy' },
]

const DISH_CATEGORIES = new Set(['Meals', 'Desserts', 'Fast food'])

function inGroup(food, key) {
  if (key === 'All') return true
  if (key === 'Dishes') return DISH_CATEGORIES.has(food.category)
  return food.category === key
}

const round1 = (n) => Math.round(n * 10) / 10

export default function FoodLibrary() {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('All')
  const [selectedId, setSelectedId] = useState(
    () => FOODS.find((food) => food.id === 'samosa')?.id || FOODS[0].id,
  )
  const [grams, setGrams] = useState(() => FOODS.find((f) => f.id === 'samosa')?.serving || 100)

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return FOODS.filter((food) => {
      if (!inGroup(food, group)) return false
      if (!q) return true
      return food.name.toLowerCase().includes(q) || food.category.toLowerCase().includes(q)
    })
  }, [query, group])

  const selected = useMemo(
    () => FOODS.find((food) => food.id === selectedId) || FOODS[0],
    [selectedId],
  )

  const per100 = selected.per100
  const factor = grams / 100
  const scaled = {
    kcal: Math.round(per100.kcal * factor),
    protein: round1(per100.protein * factor),
    carbs: round1(per100.carbs * factor),
    fat: round1(per100.fat * factor),
    fiber: round1(per100.fiber * factor),
    sugar: round1(per100.sugar * factor),
  }

  // Energy split, the simplest honest way to show what a portion is made of.
  const energy = {
    protein: per100.protein * 4 * factor,
    carbs: per100.carbs * 4 * factor,
    fat: per100.fat * 9 * factor,
  }
  const energyTotal = energy.protein + energy.carbs + energy.fat || 1
  const split = [
    { label: 'Protein', value: energy.protein, color: '#B4574B' },
    { label: 'Carbs', value: energy.carbs, color: '#C9A227' },
    { label: 'Fat', value: energy.fat, color: '#4F8A5B' },
  ].map((row) => ({ ...row, percent: Math.round((row.value / energyTotal) * 100) }))

  const recipe = useMemo(() => ingredientsFor(selected.id, grams), [selected, grams])
  const wholeFood = recipe.length <= 1 && (recipe[0]?.share ?? 100) >= 100
  const allergens = useMemo(() => allergensFor(selected.id), [selected])
  const micro = useMemo(() => microFor(selected.id, grams), [selected, grams])
  const hasMicro = micro.some((row) => row.value > 0)
  const accent = CATEGORY_ACCENT[selected.category] || '#14532D'
  const vitamins = micro.filter((row) => row.group === 'Vitamins')
  const minerals = micro.filter((row) => row.group === 'Minerals')

  const pick = (food) => {
    setSelectedId(food.id)
    setGrams(food.serving)
  }

  return (
    <div className="space-y-5">
      <LuxeHeading
        eyebrow="Reference library"
        title="Analyse any"
        accent="sample food"
        subtitle="Every fruit, vegetable and dish in the nutrition table, with a live portion slider, vitamins and minerals, and the full ingredient breakdown of whatever you pick."
      />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ['Foods', FOODS.length],
          ['Fruits', FOODS.filter((f) => f.category === 'Fruit').length],
          ['Vegetables', FOODS.filter((f) => f.category === 'Vegetable').length],
          ['Dishes', FOODS.filter((f) => DISH_CATEGORIES.has(f.category)).length],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl bg-sand/60 px-3 py-2">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-muted">{label}</p>
            <p className="mt-0.5 font-display text-[19px] font-extrabold tracking-tight text-ink">{value}</p>
          </div>
        ))}
      </div>

      {/* Category nav bar */}
      <div className="sticky top-2 z-20 rounded-2xl border border-line bg-cream/90 px-2 py-2 shadow-[0_10px_24px_-20px_rgba(20,32,24,0.55)] backdrop-blur">
        <div className="flex items-center gap-2">
          <nav
            aria-label="Food categories"
            className="scroll-thin flex flex-1 items-center gap-0.5 overflow-x-auto"
          >
            {GROUPS.map((option) => {
              const active = group === option.key
              return (
                <button
                  key={option.key}
                  onClick={() => setGroup(option.key)}
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'relative shrink-0 rounded-lg px-3 py-2 text-[12px] transition',
                    active
                      ? 'font-bold text-forest'
                      : 'font-semibold text-muted hover:bg-sand/70 hover:text-ink',
                  )}
                >
                  {option.label}
                  {active ? (
                    <span className="absolute inset-x-2 bottom-0.5 h-[2px] rounded-full bg-forest" />
                  ) : null}
                </button>
              )
            })}
          </nav>
          <div className="relative hidden w-56 shrink-0 sm:block">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search foods…"
              className="field h-9 pl-9 text-[12px]"
              aria-label="Search foods"
            />
          </div>
        </div>
        <div className="relative mt-2 sm:hidden">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search foods…"
            className="field h-9 pl-9 text-[12px]"
            aria-label="Search foods"
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:items-start">
        <div>
          <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
            {results.length} {results.length === 1 ? 'food' : 'foods'} · {group === 'All' ? 'all categories' : GROUPS.find((g) => g.key === group)?.label}
          </p>

          {results.length === 0 ? (
            <Card className="py-14 text-center">
              <p className="text-[13px] text-muted">Nothing matches “{query}”. Try a shorter name.</p>
            </Card>
          ) : (
            <div className="grid max-h-[68vh] gap-2 overflow-y-auto pr-1 sm:grid-cols-2" data-lenis-prevent>
              {results.map((food) => {
                const isActive = food.id === selectedId
                const color = CATEGORY_ACCENT[food.category] || '#14532D'
                return (
                  <button
                    key={food.id}
                    onClick={() => pick(food)}
                    aria-pressed={isActive}
                    className={cx(
                      'flex items-center gap-3 rounded-2xl border p-2.5 text-left transition',
                      isActive
                        ? 'border-forest/30 bg-white shadow-[-4px_-4px_9px_rgba(255,255,255,0.95),4px_5px_11px_rgba(30,36,33,0.13)]'
                        : 'border-line bg-white/70 hover:border-moss/40 hover:bg-white',
                    )}
                  >
                    <span
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-[32px] leading-none"
                      style={{ backgroundColor: `${color}1f` }}
                    >
                      {food.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-bold text-ink">{food.name}</span>
                      <span className="mt-1 flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                        <span className="truncate text-[10px] font-semibold text-muted">{food.category}</span>
                      </span>
                      <span className="mt-0.5 block text-[11px] font-semibold text-moss">
                        {food.per100.kcal} kcal / 100 g
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <Card className="h-fit p-5 sm:p-6 lg:sticky lg:top-20">
          <div className="flex items-start gap-3">
            <span
              className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-2xl text-[46px] leading-none"
              style={{ backgroundColor: `${accent}1f` }}
            >
              {selected.emoji}
            </span>
            <div className="min-w-0">
              <p className="font-display text-[24px] font-extrabold leading-tight text-ink">{selected.name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <Badge tone="lime">{selected.category}</Badge>
                {wholeFood ? <Badge tone="outline">Whole food</Badge> : <Badge tone="sand">{recipe.length} ingredients</Badge>}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-sand/50 px-3 py-2.5">
            <div className="flex items-baseline justify-between">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">Portion</p>
              <p className="text-[16px] font-extrabold text-ink">{grams} g</p>
            </div>
            <input
              type="range"
              min={10}
              max={600}
              step={5}
              value={grams}
              onChange={(e) => setGrams(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#14532D]"
              aria-label="Portion weight in grams"
            />
            <div className="mt-1 flex items-center justify-between text-[12px] font-semibold text-muted">
              <span>10 g</span>
              <button
                onClick={() => setGrams(selected.serving)}
                className="rounded-full bg-white px-2.5 py-1 text-[12px] font-bold text-forest hover:bg-limeSoft"
              >
                Typical {selected.serving} g
              </button>
              <span>600 g</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-1.5">
            {[
              ['Energy', scaled.kcal, 'kcal'],
              ['Protein', scaled.protein, 'g'],
              ['Carbs', scaled.carbs, 'g'],
              ['Fat', scaled.fat, 'g'],
              ['Fibre', scaled.fiber, 'g'],
              ['Sugar', scaled.sugar, 'g'],
            ].map(([label, value, unit]) => (
              <div key={label} className="rounded-xl bg-sand/60 px-3 py-2.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
                <p className="mt-1 text-[19px] font-extrabold leading-none text-ink">
                  {value}
                  <span className="ml-1 text-[11.5px] font-semibold text-muted">{unit}</span>
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4">
            <p className="text-[11.5px] font-bold uppercase tracking-[0.18em] text-gilt">Energy split</p>
            <div className="mt-2 flex h-3.5 w-full overflow-hidden rounded-full bg-line/60">
              {split.map((row) => (
                <div
                  key={row.label}
                  style={{ width: `${row.percent}%`, backgroundColor: row.color }}
                  title={`${row.label} ${row.percent}%`}
                />
              ))}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
              {split.map((row) => (
                <span key={row.label} className="flex items-center gap-1.5 text-[12.5px] font-semibold text-muted">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: row.color }} />
                  {row.label} {row.percent}%
                </span>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11.5px] font-bold uppercase tracking-[0.18em] text-gilt">Vitamins & minerals</p>
              <span className="text-[11.5px] font-semibold text-muted">
                {hasMicro ? `% daily value · ${grams} g` : 'no USDA record'}
              </span>
            </div>
            {hasMicro ? (
              <div className="mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-2">
                {[...vitamins, ...minerals].map((row) => (
                  <div key={row.key} className="flex items-center gap-1.5">
                    <span className="w-[104px] shrink-0 text-[13px] font-semibold text-ink">{row.label}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line/60">
                      <span
                        className="block h-full rounded-full bg-forest/80"
                        style={{ width: `${Math.min(100, row.percent)}%` }}
                      />
                    </span>
                    <span className="w-[78px] shrink-0 text-right text-[12.5px] font-semibold tabular-nums text-muted">
                      {row.value}
                      <span className="ml-0.5">{row.unit}</span>
                      <span className="ml-1 text-ink">{row.percent}%</span>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 rounded-lg bg-sand/60 px-3 py-2.5 text-[13px] leading-relaxed text-muted">
                This food has no SR Legacy vitamin record, so every value reads 0%. That is a missing record,
                not a claim that it contains none.
              </p>
            )}
          </div>

          <div className="mt-4">
            <SectionHeading
              title={wholeFood ? 'Composition' : 'Ingredients'}
              subtitle={`At ${grams} g`}
            />
            {wholeFood ? (
              <p className="mt-2 rounded-lg bg-sand/50 px-3 py-2.5 text-[13.5px] leading-relaxed text-muted">
                {selected.name} is eaten as it is, so there is no recipe to split: the figures above
                describe the whole food.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {recipe.map((ingredient) => (
                  <li key={ingredient.name} className="rounded-lg bg-sand/50 px-2.5 py-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[13.5px] font-semibold text-ink">{ingredient.name}</span>
                      <span className="shrink-0 text-[12.5px] font-semibold text-muted">
                        {ingredient.grams} g · {ingredient.share}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${Math.min(100, ingredient.share)}%`, backgroundColor: accent }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-4">
            <p className="text-[11.5px] font-bold uppercase tracking-[0.18em] text-gilt">Allergens</p>
            {allergens.length ? (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {allergens.map((allergen) => (
                  <Badge key={allergen} tone="danger">
                    {allergen}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                None implied by the reference ingredients. Check packaging if an allergy matters.
              </p>
            )}
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-forest/[0.04] px-3 py-2.5">
            <Sparkles size={15} className="mt-0.5 shrink-0 text-forest" />
            <p className="text-[12px] leading-relaxed text-muted">
              Per-100 g values come from USDA FoodData Central and scale with the slider. {INGREDIENT_SOURCE_NOTE}
            </p>
          </div>

          <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={() => setGrams(selected.serving)}>
            <UtensilsCrossed size={14} /> Reset to a typical serving
          </Button>
        </Card>
      </div>
    </div>
  )
}
