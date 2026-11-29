import { useMemo, useState } from 'react'
import { FOODS } from '../data/foods.js'
import { INGREDIENT_SOURCE_NOTE } from '../data/dishIngredients.js'
import { allergensFor, ingredientsFor } from '../lib/ingredients.js'
import { Badge, Card, Modal, SectionHeading } from './ui.jsx'
import { cx } from '../lib/utils.js'

/**
 * A small browsing shelf of sample foods on the scanner's side column.
 * Picking one opens the reference view for it: per-100 g nutrition and, for a
 * composed dish, every ingredient of its standard preparation at that weight.
 * Nothing is added to a meal from here; it is reference material only.
 */

const GROUPS = [
  {
    label: 'Fruits',
    hint: '8 fruits',
    ids: ['apple', 'banana', 'orange', 'strawberry', 'blueberry', 'grapes', 'mango', 'pineapple'],
  },
  {
    label: 'Vegetables',
    hint: '8 vegetables',
    ids: ['tomato', 'carrot', 'broccoli', 'spinach', 'lettuce', 'cucumber', 'bell pepper', 'potato'],
  },
  {
    label: 'Dishes',
    hint: '12 dishes',
    ids: [
      'pizza',
      'hamburger',
      'sushi',
      'samosa',
      'fried rice',
      'risotto',
      'lasagna',
      'caesar salad',
      'pancakes',
      'hummus',
      'taco',
      'tiramisu',
    ],
  },
]

const FOOD_BY_ID = new Map(FOODS.map((food) => [food.id, food]))

const SECTIONS = GROUPS.map((group) => ({
  ...group,
  foods: group.ids.map((id) => FOOD_BY_ID.get(id)).filter(Boolean),
}))

const NUTRIENTS = [
  ['Energy', 'kcal'],
  ['Protein', 'protein'],
  ['Carbs', 'carbs'],
  ['Fat', 'fat'],
  ['Fibre', 'fiber'],
  ['Sugar', 'sugar'],
]

export default function FoodSamples() {
  const [group, setGroup] = useState(SECTIONS[0].label)
  const [selected, setSelected] = useState(null)

  const active = SECTIONS.find((section) => section.label === group) || SECTIONS[0]

  // Per-100 g composition, so every number in the dialog is comparable.
  const ingredients = useMemo(
    () => (selected ? ingredientsFor(selected.id, 100) : []),
    [selected],
  )
  // A row whose only "ingredient" is the food itself is a whole food, not a
  // recipe, so it is described as one rather than shown as a 100% list.
  const wholeFood = ingredients.length <= 1 && (ingredients[0]?.share ?? 100) >= 100
  const allergens = useMemo(() => (selected ? allergensFor(selected.id) : []), [selected])

  return (
    <Card className="p-5">
      <SectionHeading
        title="Food samples"
        subtitle="Tap a food to see its ingredients and per-100 g values"
      />

      <div className="mt-3 flex gap-1.5 overflow-x-auto scroll-thin pb-1">
        {SECTIONS.map((section) => (
          <button
            key={section.label}
            onClick={() => setGroup(section.label)}
            className={cx(
              'shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition',
              section.label === group ? 'bg-forest text-cream' : 'bg-sand text-muted hover:text-ink',
            )}
          >
            {section.label}
          </button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-1.5">
        {active.foods.map((food) => {
          const recipe = ingredientsFor(food.id, 100)
          const wholeFood = recipe.length <= 1 && (recipe[0]?.share ?? 100) >= 100
          return (
            <button
              key={food.id}
              onClick={() => setSelected(food)}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-2 py-1.5 text-left transition hover:border-moss/40 focus-ring"
            >
              <span className="text-[13px]">{food.emoji}</span>
              <span className="min-w-0">
                <span className="block truncate text-[11px] font-semibold text-ink">{food.name}</span>
                <span className="block text-[9.5px] text-muted">
                  {wholeFood ? 'Whole food' : `${recipe.length} ingredients`}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      <p className="mt-2.5 text-[10px] leading-relaxed text-muted">
        Per-100 g values from USDA FoodData Central. Open any food to see its full ingredient
        breakdown.
      </p>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.emoji} ${selected.name}` : ''}
        description={selected ? `${selected.category} · per-100 g reference` : ''}
      >
        {selected ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-1.5">
              {NUTRIENTS.map(([label, key]) => (
                <div key={key} className="rounded-lg bg-sand/60 px-2 py-1.5">
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
                  <p className="mt-0.5 text-[13px] font-extrabold text-ink">
                    {selected.per100[key]}
                    <span className="ml-1 text-[9.5px] font-semibold text-muted">
                      {key === 'kcal' ? 'kcal' : 'g'}
                    </span>
                  </p>
                </div>
              ))}
            </div>

            <div>
              <p className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-gilt">
                Ingredients per 100 g
              </p>
              {ingredients.length && !wholeFood ? (
                <ul className="mt-1.5 space-y-1.5">
                  {ingredients.map((ingredient) => (
                    <li key={ingredient.name} className="rounded-lg bg-sand/50 px-2.5 py-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[12px] font-semibold text-ink">{ingredient.name}</span>
                        <span className="shrink-0 text-[10.5px] font-semibold text-muted">
                          {ingredient.grams} g · {ingredient.share}%
                        </span>
                      </div>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white">
                        <div
                          className="h-full rounded-full bg-moss"
                          style={{ width: `${Math.min(100, ingredient.share)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 rounded-lg bg-sand/50 px-2.5 py-2 text-[11.5px] leading-relaxed text-muted">
                  Whole food, so there is no recipe breakdown: the nutrition above is for{' '}
                  {selected.name.toLowerCase()} exactly as it is eaten.
                </p>
              )}
            </div>

            <div>
              <p className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-gilt">Allergens</p>
              {allergens.length ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {allergens.map((allergen) => (
                    <Badge key={allergen} tone="danger">
                      {allergen}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
                  None implied by the reference ingredients. Check packaging if an allergy matters.
                </p>
              )}
            </div>

            <p className="text-[10px] leading-relaxed text-muted">{INGREDIENT_SOURCE_NOTE}</p>
          </div>
        ) : null}
      </Modal>
    </Card>
  )
}
