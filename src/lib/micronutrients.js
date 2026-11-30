import { MICRO_PER100 } from '../data/micronutrients.js'
import { round } from './utils.js'

/**
 * Vitamins and minerals tracked by the reference table.
 *
 * `dv` is the US FDA Daily Value for a 2,000 kcal diet, the figure the familiar
 * "% daily value" on a nutrition label uses. It is a labelling reference, not a
 * personal target.
 */
export const MICRO_NUTRIENTS = [
  { key: 'vitc', label: 'Vitamin C', unit: 'mg', dv: 90, group: 'Vitamins', digits: 1 },
  { key: 'vita', label: 'Vitamin A', unit: 'µg', dv: 900, group: 'Vitamins', digits: 0 },
  { key: 'vitd', label: 'Vitamin D', unit: 'µg', dv: 20, group: 'Vitamins', digits: 1 },
  { key: 'vite', label: 'Vitamin E', unit: 'mg', dv: 15, group: 'Vitamins', digits: 2 },
  { key: 'vitk', label: 'Vitamin K', unit: 'µg', dv: 120, group: 'Vitamins', digits: 1 },
  { key: 'b1', label: 'Thiamin (B1)', unit: 'mg', dv: 1.2, group: 'Vitamins', digits: 3 },
  { key: 'b2', label: 'Riboflavin (B2)', unit: 'mg', dv: 1.3, group: 'Vitamins', digits: 3 },
  { key: 'b3', label: 'Niacin (B3)', unit: 'mg', dv: 16, group: 'Vitamins', digits: 2 },
  { key: 'b6', label: 'Vitamin B6', unit: 'mg', dv: 1.7, group: 'Vitamins', digits: 3 },
  { key: 'folate', label: 'Folate', unit: 'µg', dv: 400, group: 'Vitamins', digits: 0 },
  { key: 'b12', label: 'Vitamin B12', unit: 'µg', dv: 2.4, group: 'Vitamins', digits: 2 },
  { key: 'calcium', label: 'Calcium', unit: 'mg', dv: 1300, group: 'Minerals', digits: 0 },
  { key: 'iron', label: 'Iron', unit: 'mg', dv: 18, group: 'Minerals', digits: 2 },
  { key: 'magnesium', label: 'Magnesium', unit: 'mg', dv: 420, group: 'Minerals', digits: 0 },
  { key: 'potassium', label: 'Potassium', unit: 'mg', dv: 4700, group: 'Minerals', digits: 0 },
  { key: 'sodium', label: 'Sodium', unit: 'mg', dv: 2300, group: 'Minerals', digits: 0 },
  { key: 'zinc', label: 'Zinc', unit: 'mg', dv: 11, group: 'Minerals', digits: 2 },
]

/** True when the reference table has an SR Legacy micronutrient row for this food. */
export function hasMicroRecord(foodId) {
  return Boolean(foodId && MICRO_PER100[foodId])
}

function scaleRow(row, grams) {
  const factor = Math.max(0, grams) / 100
  const out = {}
  for (const nutrient of MICRO_NUTRIENTS) out[nutrient.key] = (row?.[nutrient.key] || 0) * factor
  return out
}

/**
 * Vitamins and minerals for one food at a weight, as { value, percent } rows.
 * A food with no record yields all zeros — the caller labels those as missing
 * rather than treating the zero as proof the nutrient is absent.
 */
export function microFor(foodId, grams) {
  const row = MICRO_PER100[foodId] || null
  const scaled = scaleRow(row, grams)
  return MICRO_NUTRIENTS.map((nutrient) => {
    const value = scaled[nutrient.key] || 0
    return {
      ...nutrient,
      value: round(value, nutrient.digits),
      percent: Math.min(999, Math.round((value / nutrient.dv) * 100)),
    }
  })
}

/** Summed micronutrients across meal items ({ foodId, grams }). */
export function microTotals(items = []) {
  const total = {}
  for (const nutrient of MICRO_NUTRIENTS) total[nutrient.key] = 0
  let recordedItems = 0
  for (const item of items) {
    const row = MICRO_PER100[item?.foodId]
    if (!row) continue
    recordedItems += 1
    const scaled = scaleRow(row, item.grams)
    for (const nutrient of MICRO_NUTRIENTS) total[nutrient.key] += scaled[nutrient.key]
  }
  return {
    rows: MICRO_NUTRIENTS.map((nutrient) => ({
      ...nutrient,
      value: round(total[nutrient.key], nutrient.digits),
      percent: Math.min(999, Math.round((total[nutrient.key] / nutrient.dv) * 100)),
    })),
    recordedItems,
    isPartial: recordedItems > 0 && recordedItems < items.length,
    hasAny: recordedItems > 0,
  }
}
