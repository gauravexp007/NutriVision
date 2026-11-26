import { round } from './utils.js'

export const NUTRIENTS = [
  { key: 'kcal', label: 'Calories', short: 'kcal', unit: 'kcal', color: '#14532D', digits: 0 },
  { key: 'protein', label: 'Protein', short: 'Protein', unit: 'g', color: '#3D7A58', digits: 1 },
  { key: 'carbs', label: 'Carbohydrate', short: 'Carbs', unit: 'g', color: '#C9A227', digits: 1 },
  { key: 'fat', label: 'Fat', short: 'Fat', unit: 'g', color: '#C4703F', digits: 1 },
  { key: 'fiber', label: 'Fibre', short: 'Fibre', unit: 'g', color: '#7C9A4A', digits: 1 },
  { key: 'sugar', label: 'Sugar', short: 'Sugar', unit: 'g', color: '#C77C9B', digits: 1 },
]

export const MACROS = [
  { key: 'protein', label: 'Protein', color: '#14532D', kcalPerGram: 4 },
  { key: 'carbs', label: 'Carbs', color: '#C9A227', kcalPerGram: 4 },
  { key: 'fat', label: 'Fat', color: '#C4703F', kcalPerGram: 9 },
]

/** Scale a per-100 g nutrition record to an arbitrary gram weight. */
export function scaleNutrition(per100, grams) {
  const factor = Math.max(0, grams) / 100
  return {
    kcal: round(per100.kcal * factor, 0),
    protein: round(per100.protein * factor, 1),
    carbs: round(per100.carbs * factor, 1),
    fat: round(per100.fat * factor, 1),
    fiber: round(per100.fiber * factor, 1),
    sugar: round(per100.sugar * factor, 1),
  }
}

const EMPTY = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0 }

/** Sum the nutrition of a list of meal items ({ grams, per100 }). */
export function sumNutrition(items = []) {
  return items.reduce((total, item) => {
    if (!item || !item.per100) return total
    const scaled = scaleNutrition(item.per100, item.grams)
    return {
      kcal: total.kcal + scaled.kcal,
      protein: round(total.protein + scaled.protein, 1),
      carbs: round(total.carbs + scaled.carbs, 1),
      fat: round(total.fat + scaled.fat, 1),
      fiber: round(total.fiber + scaled.fiber, 1),
      sugar: round(total.sugar + scaled.sugar, 1),
    }
  }, { ...EMPTY })
}

/** Percentage of calories contributed by each macro (alcohol/fibre ignored). */
export function macroDistribution(totals) {
  const energy = {
    protein: (totals.protein || 0) * 4,
    carbs: (totals.carbs || 0) * 4,
    fat: (totals.fat || 0) * 9,
  }
  const sum = energy.protein + energy.carbs + energy.fat
  if (sum <= 0) return { protein: 0, carbs: 0, fat: 0, hasData: false }
  return {
    protein: Math.round((energy.protein / sum) * 100),
    carbs: Math.round((energy.carbs / sum) * 100),
    fat: Math.round((energy.fat / sum) * 100),
    hasData: true,
  }
}

export const PROFILE_DEFAULT_TARGETS = {
  kcal: 2100,
  protein: 130,
  carbs: 230,
  fat: 70,
  fiber: 30,
  sugar: 50,
}
