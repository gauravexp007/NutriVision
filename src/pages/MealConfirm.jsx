import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  ChefHat,
  CircleSlash,
  Info,
  Leaf,
  ScanLine,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react'
import { Badge, Button, Card, LuxeHeading, SectionHeading } from '../components/ui.jsx'
import { MEAL_TYPES } from '../components/MealCard.jsx'
import { allergensFor, ingredientsFor, withIngredients } from '../lib/ingredients.js'
import { macroDistribution, sumNutrition } from '../lib/nutrition.js'
import { microTotals } from '../lib/micronutrients.js'
import { INGREDIENT_SOURCE_NOTE } from '../data/dishIngredients.js'
import { cx, mealTypeForNow } from '../lib/utils.js'
import { useApp } from '../store/AppContext.jsx'

/**
 * The "did you actually eat this?" step.
 *
 * A scan on its own is not intake: nothing reaches the daily totals until the
 * person confirms they ate it. Saying no throws the draft away and writes no
 * history, which keeps the diary honest about what was actually eaten.
 */

export default function MealConfirm() {
  const navigate = useNavigate()
  const { pendingScan, setPendingScan, addMeal } = useApp()
  const [saved, setSaved] = useState(null)

  const items = useMemo(
    () => (pendingScan?.items || []).map((item) => withIngredients(item)),
    [pendingScan],
  )
  const totals = useMemo(() => sumNutrition(items), [items])
  const distribution = useMemo(() => macroDistribution(totals), [totals])
  const micro = useMemo(() => microTotals(items), [items])
  const allergens = useMemo(
    () => [...new Set(items.flatMap((item) => allergensFor(item.foodId)))],
    [items],
  )
  const ingredientBlocks = useMemo(
    () =>
      items.map((item) => ({
        item,
        list: ingredientsFor(item.foodId, item.grams, item.name),
      })),
    [items],
  )
  const mealName = items.map((item) => item.name).join(' & ') || 'Meal'
  const vitamins = micro.rows.filter((row) => row.group === 'Vitamins')
  const minerals = micro.rows.filter((row) => row.group === 'Minerals')

  const logMeal = () => {
    const record = addMeal({
      name: mealName,
      mealType: mealTypeForNow(),
      items: items.map(({ estimate, ...rest }) => rest),
      imageDataUrl: pendingScan?.imageDataUrl || null,
      source: pendingScan?.source,
      model: pendingScan?.model,
    })
    setSaved(record)
    setPendingScan(null)
  }

  if (!pendingScan && !saved) {
    return (
      <Card>
        <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
          <ScanLine size={24} className="text-moss" />
          <p className="font-display text-[20px] font-extrabold text-ink">Nothing waiting to be confirmed</p>
          <p className="max-w-sm text-[12.5px] leading-relaxed text-muted">
            Scan a plate first, then come back here to say whether you ate it. Nothing is added to your day
            until you confirm.
          </p>
          <Link to="/scan">
            <Button>
              <ScanLine size={16} /> Open the food scanner
            </Button>
          </Link>
        </div>
      </Card>
    )
  }

  if (saved) {
    const savedTotals = sumNutrition(saved.items || [])
    return (
      <Card className="overflow-hidden">
        <div className="bg-forest px-6 py-8 text-cream">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-lime">Added to today</p>
          <p className="mt-2 font-luxe text-[38px] font-semibold leading-none">{saved.name}</p>
          <p className="mt-2 text-[13px] text-cream/75">
            {savedTotals.kcal} kcal · {savedTotals.protein}g protein · {savedTotals.carbs}g carbs ·{' '}
            {savedTotals.fat}g fat · logged as {saved.mealType}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 p-5">
          <Button onClick={() => navigate('/')}>
            <Check size={16} /> See today&rsquo;s totals
          </Button>
          <Link to="/history">
            <Button variant="secondary">Open meal history</Button>
          </Link>
          <Link to="/scan" className="ml-auto">
            <Button variant="ghost" size="sm">
              Scan another plate <ArrowRight size={14} />
            </Button>
          </Link>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-5">
      <LuxeHeading
        eyebrow="One last question"
        title="Did you eat"
        accent="this today?"
        subtitle="Nothing has been added to your diary yet. Confirm the plate and its ingredients land in today's totals, or skip it and no history is written."
      />

      {/* Hero block */}
      <div className="overflow-hidden rounded-[22px] bg-forest text-cream">
        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lime/15 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.16em] text-lime">
                <Sparkles size={11} /> Recognised plate
              </span>
              {pendingScan.recognition ? (
                <span className="rounded-full bg-cream/10 px-2.5 py-1 text-[10.5px] font-semibold text-cream/80">
                  {Math.round((pendingScan.recognition.probability || 0) * 100)}% match
                </span>
              ) : null}
            </div>
            <p className="mt-3 font-luxe text-[34px] font-semibold leading-[1.05] sm:text-[42px]">
              {mealName}
            </p>
            <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-cream/70">
              {items.length} item{items.length === 1 ? '' : 's'} ·{' '}
              {items.reduce((sum, item) => sum + (item.grams || 0), 0)} g on the plate ·{' '}
              {pendingScan.plateWeight ? `you entered ${pendingScan.plateWeight} g` : 'typical serving weights'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {items.map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cream/[0.08] px-2.5 py-1.5 text-[11.5px] font-semibold text-cream/90"
                >
                  <span className="text-[14px]">{item.emoji}</span>
                  {item.name}
                  <span className="text-cream/50">{item.grams} g</span>
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-cream/[0.07] p-4">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.24em] text-lime">This plate</p>
            <p className="mt-1 font-display text-[46px] font-extrabold leading-none tracking-tight tabular-nums">
              {totals.kcal}
              <span className="ml-1.5 text-[14px] font-bold text-cream/60">kcal</span>
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                ['Protein', totals.protein],
                ['Carbs', totals.carbs],
                ['Fat', totals.fat],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-cream/50">{label}</p>
                  <p className="text-[16px] font-extrabold tabular-nums">{value}g</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* The question */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-display text-[17px] font-extrabold text-ink">Did you eat this today?</p>
            <p className="mt-1 max-w-md text-[12px] leading-relaxed text-muted">
              Yes adds every ingredient above to {mealTypeForNow().toLowerCase()} and saves it to today.
              No keeps your diary untouched.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="lg" onClick={logMeal}>
              <Check size={17} /> Yes, I ate it
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => {
                setPendingScan(null)
                navigate('/scan')
              }}
            >
              <CircleSlash size={16} /> Not today
            </Button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-3">
          <Link
            to="/results"
            className="text-[11.5px] font-bold text-moss underline decoration-moss/30 underline-offset-2 hover:text-forest focus-ring"
          >
            Wrong food or portion? Adjust it first
          </Link>
          <span className="text-[10.5px] text-muted">
            Logged as {MEAL_TYPES.includes(mealTypeForNow()) ? mealTypeForNow() : 'the current meal'}
          </span>
        </div>
      </Card>

      {/* Macro block */}
      <Card className="p-5">
        <SectionHeading title="Macronutrients" subtitle={`For the ${items.reduce((s, i) => s + (i.grams || 0), 0)} g plate`} />
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ['Energy', totals.kcal, 'kcal'],
            ['Protein', totals.protein, 'g'],
            ['Carbs', totals.carbs, 'g'],
            ['Fat', totals.fat, 'g'],
            ['Fibre', totals.fiber, 'g'],
            ['Sugar', totals.sugar, 'g'],
          ].map(([label, value, unit]) => (
            <div key={label} className="rounded-xl bg-sand/60 px-3 py-2">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-muted">{label}</p>
              <p className="mt-0.5 font-display text-[20px] font-extrabold tabular-nums text-ink">
                {value}
                <span className="ml-1 text-[10px] font-semibold text-muted">{unit}</span>
              </p>
            </div>
          ))}
        </div>
        {distribution.hasData ? (
          <div className="mt-3">
            <div className="flex h-2.5 overflow-hidden rounded-full bg-line/60">
              {[
                ['Protein', distribution.protein, '#B4574B'],
                ['Carbs', distribution.carbs, '#C9A227'],
                ['Fat', distribution.fat, '#4F8A5B'],
              ].map(([label, percent, color]) => (
                <div key={label} style={{ width: `${percent}%`, backgroundColor: color }} title={`${label} ${percent}%`} />
              ))}
            </div>
            <p className="mt-1.5 text-[10.5px] font-semibold text-muted">
              {distribution.protein}% protein · {distribution.carbs}% carbs · {distribution.fat}% fat of energy
            </p>
          </div>
        ) : null}
      </Card>

      {/* Micronutrient block */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionHeading
            title="Vitamins & minerals"
            subtitle={
              micro.hasAny
                ? micro.isPartial
                  ? 'Some items in this plate have no USDA vitamin record, so those values are incomplete'
                  : 'Per the USDA record for this food, as % of the daily value'
                : 'No USDA vitamin or mineral record for this food'
            }
          />
          <Badge tone={micro.hasAny ? 'lime' : 'outline'}>
            {micro.hasAny ? '% daily value' : 'not recorded'}
          </Badge>
        </div>
        {!micro.hasAny ? (
          <p className="mt-3 rounded-xl bg-sand/60 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted">
            Prepared dishes are not in the SR Legacy dataset as plates, so the list below reads 0% for this
            plate. That is a missing record, not a claim that the food contains none of these nutrients.
          </p>
        ) : null}
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          {[
            ['Vitamins', vitamins],
            ['Minerals', minerals],
          ].map(([title, rows]) => (
            <div key={title}>
              <p className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-gilt">{title}</p>
              <ul className="mt-2 space-y-1.5">
                {rows.map((row) => (
                  <li key={row.key} className="flex items-center gap-2">
                    <span className="w-[104px] shrink-0 text-[11.5px] font-semibold text-ink">{row.label}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line/60">
                      <span
                        className={cx('block h-full rounded-full', row.percent >= 30 ? 'bg-forest' : 'bg-moss/70')}
                        style={{ width: `${Math.min(100, row.percent)}%` }}
                      />
                    </span>
                    <span className="w-[86px] shrink-0 text-right text-[10.5px] font-semibold tabular-nums text-muted">
                      {row.value} {row.unit}
                      <span className="ml-1 text-ink">{row.percent}%</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      {/* Ingredient blocks */}
      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:items-start">
        <Card className="p-5">
          <SectionHeading title="Ingredients on the plate" subtitle="Scaled to the portion for each item" />
          <div className="mt-4 space-y-4">
            {ingredientBlocks.map(({ item, list }) => (
              <div key={item.id}>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-[13.5px] font-bold text-ink">
                    <span className="mr-1">{item.emoji}</span>
                    {item.name}
                  </p>
                  <p className="shrink-0 text-[11.5px] font-semibold text-muted">{item.grams} g</p>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {list.map((ingredient) => (
                    <span key={ingredient.name} className="luxe-chip">
                      {ingredient.name}
                      <span>{ingredient.grams} g</span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10.5px] leading-relaxed text-muted">{INGREDIENT_SOURCE_NOTE}</p>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Leaf size={14} className="text-moss" />
              <p className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-gilt">Allergens</p>
            </div>
            {allergens.length ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {allergens.map((allergen) => (
                  <Badge key={allergen} tone="danger">
                    {allergen}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                None implied by the reference ingredients. Check packaging when an allergy matters.
              </p>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-start gap-2">
              <ChefHat size={15} className="mt-0.5 shrink-0 text-moss" />
              <div>
                <p className="text-[12px] font-bold text-ink">How these figures are built</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                  The model names the dish, the reference recipe sets the ingredient shares, and USDA
                  per-100 g records are multiplied by your portion. Nothing here is measured from the photo
                  itself.
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-forest/[0.04] px-3 py-2.5">
              <Info size={13} className="mt-0.5 shrink-0 text-forest" />
              <p className="text-[10px] leading-relaxed text-muted">
                Percent daily values use the FDA 2,000 kcal labelling reference, not a personal target.
              </p>
            </div>
            <Link to="/results" className="mt-3 block">
              <Button variant="secondary" size="sm" className="w-full">
                <UtensilsCrossed size={14} /> Review and edit the meal
              </Button>
            </Link>
          </Card>
        </div>
      </div>
    </div>
  )
}
