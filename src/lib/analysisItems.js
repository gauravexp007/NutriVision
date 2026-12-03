import { allergensForIngredients } from './ingredients.js'
import { round, uid } from './utils.js'

/**
 * Turn the server's reading of the photo into meal items.
 *
 * The vision model identifies the food in the photograph and reads its
 * composition from standard food-composition data for that exact food, so its
 * answer is the most accurate thing the scanner has about *this* plate. The
 * local models only locate food and provide a coarse class name, so when the
 * analysis describes the dish its figures win: the per-100 g record here is
 * derived from the analysis' own portion numbers, which means the meal totals
 * are the analysed values, never a generic table swapped in.
 */

const num = (value) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/** per-100 g record derived from the analysed portion, or null when no weight. */
function per100From(food) {
  const grams = num(food?.estimatedGrams)
  if (!(grams > 0)) return null
  const factor = 100 / grams
  return {
    kcal: Math.round(num(food.kcal) * factor),
    protein: round(num(food.protein) * factor, 1),
    carbs: round(num(food.carbs) * factor, 1),
    fat: round(num(food.fat) * factor, 1),
    fiber: round(num(food.fiber) * factor, 1),
    sugar: round(num(food.sugar) * factor, 1),
  }
}

/**
 * @param {{foods: Array}} analysis server analysis payload
 * @returns {Array} meal items ready for the results page
 */
export function itemsFromAnalysis(analysis) {
  const foods = Array.isArray(analysis?.foods) ? analysis.foods : []
  return foods
    .filter((food) => food && typeof food.name === 'string' && food.name.trim())
    .map((food) => {
      const per100 = per100From(food)
      // A weight-less reading still counts, but without grams there is nothing
      // to scale, so the portion falls back to a plain 100 g record.
      const grams = per100 ? Math.max(1, Math.round(num(food.estimatedGrams))) : 100
      const record = per100 || {
        kcal: Math.round(num(food.kcal)),
        protein: round(num(food.protein), 1),
        carbs: round(num(food.carbs), 1),
        fat: round(num(food.fat), 1),
        fiber: round(num(food.fiber), 1),
        sugar: round(num(food.sugar), 1),
      }
      const ingredients = (food.ingredients || [])
        .filter((row) => row && row.name)
        .map((row) => ({
          name: row.name,
          grams: Math.max(1, Math.round(num(row.grams) || grams)),
          share: null,
        }))
      return {
        id: uid(),
        foodId: null,
        name: food.name.trim(),
        category: 'Read from the photo',
        emoji: '🍽️',
        grams,
        per100: record,
        confidence: null,
        source: 'analysis',
        description: food.description || '',
        ingredients,
        allergens: allergensForIngredients(ingredients.map((row) => row.name)),
      }
    })
}
