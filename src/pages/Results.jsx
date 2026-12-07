import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Info,
  Plus,
  Save,
  ScanLine,
  ShieldAlert,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react'
import DetectionOverlay from '../components/DetectionOverlay.jsx'
import FoodAnalysisPanel from '../components/FoodAnalysisPanel.jsx'
import FoodItemEditor from '../components/FoodItemEditor.jsx'
import FoodSearchDialog from '../components/FoodSearchDialog.jsx'
import { MacroBar, NutrientGrid } from '../components/NutritionPanel.jsx'
import { Badge, Button, Card, Disclaimer, EmptyState, InfoHint, LuxeFrame, LuxeHeading, SectionHeading } from '../components/ui.jsx'
import { MEAL_TYPES } from '../components/MealCard.jsx'
import { macroDistribution, sumNutrition } from '../lib/nutrition.js'
import { INGREDIENT_SOURCE_NOTE } from '../data/dishIngredients.js'
import { allergensFor, allergensForItems, ingredientsFor, withIngredients } from '../lib/ingredients.js'
import { researchForMeal } from '../lib/foodResearch.js'
import { cx, mealTypeForNow, uid } from '../lib/utils.js'
import { useApp } from '../store/AppContext.jsx'

function suggestName(items) {
  if (!items.length) return ''
  const names = items.slice(0, 2).map((i) => i.name.split(',')[0])
  return names.join(' & ')
}

export default function Results() {
  const navigate = useNavigate()
  const { pendingScan, setPendingScan, addMeal, profile } = useApp()
  const [items, setItems] = useState(() => (pendingScan?.items || []).map(withIngredients))
  const [mealType, setMealType] = useState(mealTypeForNow())
  const [name, setName] = useState(() => suggestName(pendingScan?.items || []))
  const [showBoxes, setShowBoxes] = useState(true)
  const [searchOpen, setSearchOpen] = useState(false)
  const [replaceId, setReplaceId] = useState(null)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState('')

  const totals = useMemo(() => sumNutrition(items), [items])
  const distribution = macroDistribution(totals)
  const ingredientRows = useMemo(
    () =>
      items.map((item) => ({
        item,
        list: item.ingredients?.length
          ? item.ingredients
          : ingredientsFor(item.foodId, item.grams, item.name),
        allergens: item.allergens?.length ? item.allergens : allergensFor(item.foodId),
      })),
    [items],
  )
  const mealAllergens = useMemo(() => allergensForItems(items), [items])

  if (!pendingScan) {
    return (
      <Card>
        <EmptyState
          icon={ScanLine}
          title="No meal to review yet"
          description="Capture a photo with your camera or upload one to start a nutrition analysis."
          action={
            <Link to="/scan">
              <Button>
                <ScanLine size={16} /> Open the food scanner
              </Button>
            </Link>
          }
        />
      </Card>
    )
  }

  const updateItem = (next) => setItems((prev) => prev.map((i) => (i.id === next.id ? next : i)))
  const removeItem = (id) => setItems((prev) => prev.filter((i) => i.id !== id))

  const handlePickFood = (food) => {
    if (replaceId) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === replaceId
            ? {
                ...item,
                foodId: food.id,
                name: food.name,
                category: food.category,
                emoji: food.emoji,
                per100: food.per100,
                source: 'corrected',
                confidence: null,
              }
            : item,
        ),
      )
      setReplaceId(null)
    } else {
      setItems((prev) => [
        ...prev,
        {
          id: uid(),
          foodId: food.id,
          name: food.name,
          category: food.category,
          emoji: food.emoji,
          grams: food.serving,
          per100: food.per100,
          confidence: null,
          source: 'manual',
        },
      ])
      if (!name) setName(food.name)
    }
    setSearchOpen(false)
  }

  const handleSave = () => {
    if (!items.length) {
      setSaveError('Add at least one food item before saving this meal.')
      return
    }
    addMeal({
      name: name.trim() || suggestName(items) || 'Meal',
      mealType,
      items: items.map(({ estimate, ...rest }) => withIngredients(rest)),
      imageDataUrl: pendingScan.imageDataUrl || null,
      source: pendingScan.source,
      model: pendingScan.model,
      // The web record the photo reading was checked against, kept small so the
      // dashboard can show it with the meal it belongs to.
      research: researchForMeal(pendingScan.analysis),
    })
    setSaved(true)
    setPendingScan(null)
    setTimeout(() => navigate('/'), 650)
  }

  return (
    <div className="space-y-5">
      <Link
        to="/scan"
        className="mb-3 inline-flex items-center gap-1.5 rounded text-[11.5px] font-bold text-muted transition hover:text-forest focus-ring"
      >
        <ArrowLeft size={13} /> Back to scanner
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <LuxeHeading
          eyebrow="The tasting report"
          title="Nutrition results"
          accent="at a glance"
          subtitle="Review what was detected, correct anything wrong and adjust portions before saving. Every figure below is traceable to the model output or the reference table."
        />
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="outline">
            <Sparkles size={11} /> {pendingScan.model || 'Manual entry'}
          </Badge>
          <Badge tone="lime">{items.length} item{items.length === 1 ? '' : 's'}</Badge>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.05fr_1fr] lg:items-start">
        {/* Left: image + provenance */}
        <div className="space-y-4 lg:sticky lg:top-6">
          <Card className="overflow-hidden luxe-card">
            {pendingScan.imageDataUrl ? (
              <>
                <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                  <p className="text-[11.5px] font-semibold text-muted">
                    {pendingScan.source === 'camera' ? 'Camera capture' : 'Uploaded image'}
                  </p>
                  <button
                    onClick={() => setShowBoxes((v) => !v)}
                    className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold text-moss transition hover:bg-sand focus-ring"
                  >
                    {showBoxes ? <EyeOff size={13} /> : <Eye size={13} />}
                    {showBoxes ? 'Hide boxes' : 'Show boxes'}
                  </button>
                </div>
                <div className="bg-[#101613] p-2">
                  <div className="luxe-plate p-1.5">
                  <DetectionOverlay
                    src={pendingScan.imageDataUrl}
                    alt="Analyzed meal"
                    detections={pendingScan.detections || []}
                    width={pendingScan.width}
                    height={pendingScan.height}
                    muted={!showBoxes}
                    className={cx('max-h-[52vh] bg-[#101613]', !showBoxes && 'invisible')}
                  />
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 bg-sand/50 px-6 py-12 text-center">
                <UtensilsCrossed size={22} className="text-moss" />
                <p className="text-[13px] font-bold text-ink">Manual entry</p>
                <p className="max-w-xs text-[11.5px] text-muted">
                  No image for this meal. Add the foods you ate and set the portions yourself.
                </p>
              </div>
            )}
            <div className="grid grid-cols-3 gap-2 border-t border-line px-4 py-3">
              {[
                ['Detected', pendingScan.detections?.length || 0],
                ['Mapped foods', pendingScan.detections?.filter((d) => d.supported).length || 0],
                ['In meal', items.length],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted">{label}</p>
                  <p className="font-display text-[18px] font-extrabold tabular-nums text-ink">{value}</p>
                </div>
              ))}
            </div>
          </Card>

          {pendingScan.unmatched?.length ? (
            <Card className="border-[#F0DDB4] bg-[#FEF9EE] p-4">
              <div className="flex items-start gap-2.5">
                <Info size={15} className="mt-0.5 shrink-0 text-[#8A6417]" />
                <div>
                  <p className="text-[12px] font-bold text-[#6E4F12]">Not in the nutrition database</p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#8A6417]">
                    The detector saw {pendingScan.unmatched.map((u) => `“${u.label}”`).join(', ')} but there is no
                    reliable nutrition record for it. Add the closest food manually so the totals stay honest.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-2.5"
                    onClick={() => {
                      setReplaceId(null)
                      setSearchOpen(true)
                    }}
                  >
                    <Plus size={14} /> Add the food
                  </Button>
                </div>
              </div>
            </Card>
          ) : null}

          {!items.length ? (
            <Card className="border-[#E7C7C1] bg-[#FCF1EF] p-4">
              <p className="flex items-center gap-1.5 text-[12px] font-bold text-[#7E3225]">
                <ShieldAlert size={14} /> Nothing recognised in this image
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-[#7E3225]/80">
                The model found no supported food. This is common for mixed dishes and home cooking. Add the
                items yourself to continue.
              </p>
            </Card>
          ) : null}
        </div>

        {/* Right: editable meal */}
        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <div className="grid gap-3">
              <div>
                <label htmlFor="meal-name" className="label mb-1.5 block">
                  Meal name
                </label>
                <input
                  id="meal-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Chicken rice bowl"
                  className="field"
                />
              </div>
              <div>
                <span className="label mb-1.5 block">Meal</span>
                <div className="flex flex-wrap gap-1 rounded-xl bg-sand p-1">
                  {MEAL_TYPES.map((type) => (
                    <button
                      key={type}
                      onClick={() => setMealType(type)}
                      className={cx(
                        'rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold transition',
                        mealType === type ? 'bg-white text-forest shadow-sm' : 'text-muted hover:text-ink',
                      )}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-sand/50 p-3.5">
              <div className="flex items-end justify-between">
                <div>
                  <p className="label">Meal total</p>
                  <p className="font-luxe text-[40px] font-semibold leading-none tabular-nums text-forest">
                    {totals.kcal}
                    <span className="ml-1 text-[13px] font-bold text-muted">kcal</span>
                  </p>
                </div>
                <p className="text-right text-[12.5px] leading-relaxed text-muted">
                  {totals.protein}g protein
                  <br />
                  {totals.carbs}g carbs · {totals.fat}g fat
                </p>
              </div>
              <MacroBar totals={totals} className="mt-3" />
              <p className="mt-2 text-[10.5px] text-muted">
                {distribution.hasData
                  ? `${distribution.protein}% protein · ${distribution.carbs}% carbs · ${distribution.fat}% fat of energy`
                  : 'Macro split appears once portions are set'}
              </p>
            </div>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionHeading title="Food items" subtitle="Adjust grams to recalculate instantly" />
            <Button variant="secondary" size="sm" onClick={() => { setReplaceId(null); setSearchOpen(true) }}>
              <Plus size={14} /> Add item
            </Button>
          </div>

          <div className="space-y-2.5">
            {items.map((item) => (
              <div key={item.id}>
                <FoodItemEditor
                  item={item}
                  units={profile.units}
                  range={item.estimate}
                  onChange={updateItem}
                  onRemove={() => removeItem(item.id)}
                />
                <button
                  onClick={() => {
                    setReplaceId(item.id)
                    setSearchOpen(true)
                  }}
                  className="mt-1 rounded px-1 text-[10.5px] font-bold text-moss underline decoration-moss/30 underline-offset-2 hover:decoration-moss focus-ring"
                >
                  Wrong food? Change “{item.name}”
                </button>
              </div>
            ))}
            {items.length === 0 ? (
              <Card className="border-dashed py-8 text-center">
                <p className="text-[12.5px] text-muted">No food items yet.</p>
                <Button variant="secondary" size="sm" className="mt-3" onClick={() => setSearchOpen(true)}>
                  <Plus size={14} /> Add your first item
                </Button>
              </Card>
            ) : null}
          </div>

          {ingredientRows.length ? (
            <Card className="p-4 sm:p-5 luxe-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SectionHeading
                  title="Ingredients on the plate"
                  subtitle="What each recognised dish is made of"
                />
                <InfoHint label={INGREDIENT_SOURCE_NOTE} />
              </div>
              <div className="mt-4 space-y-4">
                {ingredientRows.map(({ item, list, allergens }) => (
                  <div key={item.id}>
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-[20px] font-bold text-ink sm:text-[22px]">
                        <span className="mr-1">{item.emoji}</span>
                        {item.name}
                      </p>
                      <p className="shrink-0 text-[12px] font-semibold tabular-nums text-muted">
                        {item.grams} g · {list.length} ingredient{list.length === 1 ? '' : 's'}
                      </p>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {list.map((ingredient) => (
                        <span key={ingredient.name} className="luxe-chip">
                          {ingredient.name}
                          <span>{ingredient.grams} g</span>
                        </span>
                      ))}
                    </div>
                    {allergens.length ? (
                      <p className="mt-1.5 text-[11.5px] font-semibold text-clay">
                        Contains: {allergens.join(' · ')}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
              {mealAllergens.length ? (
                <div className="mt-4 rounded-xl border border-giltSoft bg-parchment px-3 py-2.5">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-gilt">
                    Allergens across this meal
                  </p>
                  <p className="mt-1 text-[11.5px] font-semibold text-ink">{mealAllergens.join(' · ')}</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-muted">
                    Derived from the reference ingredients. Check packaging and restaurant details when an
                    allergy matters.
                  </p>
                </div>
              ) : null}
              <p className="mt-3 text-[11px] leading-relaxed text-muted">{INGREDIENT_SOURCE_NOTE}</p>
            </Card>
          ) : null}

          <Card className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SectionHeading title="Full breakdown" subtitle="All six tracked nutrients" />
              <InfoHint label="Per-100 g figures are the published USDA FoodData Central values for that food, multiplied by the portion you set." />
            </div>
            <NutrientGrid totals={totals} units={profile.units} className="mt-4" />
          </Card>

          {pendingScan.analysis?.foods?.length ? (
            <FoodAnalysisPanel analysis={pendingScan.analysis} />
          ) : null}

          {saveError ? (
            <p className="rounded-lg bg-[#FCF1EF] px-3 py-2 text-[12px] font-semibold text-[#7E3225]">{saveError}</p>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleSave} size="lg" disabled={saved}>
              {saved ? <Check size={17} /> : <Save size={17} />}
              {saved ? 'Saved' : 'Save this meal'}
            </Button>
            <Button variant="secondary" size="lg" onClick={() => navigate('/scan')}>
              Discard
            </Button>
            <p className="text-[10.5px] leading-relaxed text-muted">
              Saved to your account. Portions stay editable in meal history.
            </p>
          </div>

          <Disclaimer />
        </div>
      </div>

      <FoodSearchDialog
        open={searchOpen}
        onClose={() => {
          setSearchOpen(false)
          setReplaceId(null)
        }}
        onSelect={handlePickFood}
        title={replaceId ? 'Change this food' : 'Add a food item'}
      />
    </div>
  )
}
