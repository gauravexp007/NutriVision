/**
 * The food-research stage, with the reference table in front of the web.
 *
 * The web lookup (`researchFoods` in _research.js) is the slow half of a scan:
 * a model call, sometimes with Google Search, taking several seconds. A dish in
 * the app's reference table does not need any of that — its published figures,
 * ingredients and source are already known — so it is answered here in a
 * millisecond and only the other foods wait for the web.
 */

import { researchFoods } from './_research.js'
import { matchReference, referenceResearch } from './_referenceFoods.js'

/** Strip a foods list to what the stages accept. */
function cleanFoods(foods) {
  return (Array.isArray(foods) ? foods : [])
    .filter((food) => food && typeof food.name === 'string' && food.name.trim())
    .slice(0, 5)
    .map((food) => ({
      name: food.name.trim().slice(0, 120),
      grams: Number.isFinite(Number(food.grams)) ? Math.round(Number(food.grams)) : null,
    }))
}

/**
 * Research the identified foods.
 * @param {Array<{name: string, grams?: number}>} foods
 * @param {{apiKey?: string, model?: string, signal?: AbortSignal}} options
 */
export async function researchWithReference(foods, options = {}) {
  const list = cleanFoods(foods)
  if (!list.length) {
    const error = new Error('Send the identified foods to research.')
    error.status = 400
    error.code = 'no_foods'
    throw error
  }

  const local = new Map()
  const unknown = []
  for (const food of list) {
    const entry = matchReference(food.name)
    if (entry) local.set(food.name.toLowerCase(), referenceResearch(entry, food.grams))
    else unknown.push(food)
  }

  if (!unknown.length) {
    return {
      provider: 'NutriVision reference table (USDA FDC / IFCT 2017)',
      model: null,
      foods: list.map((food) => local.get(food.name.toLowerCase())),
      researchedAt: new Date().toISOString(),
    }
  }

  const web = await researchFoods(unknown, options)
  const byName = new Map(
    (web.foods || []).map((entry) => [String(entry?.name || '').toLowerCase(), entry]),
  )
  return {
    ...web,
    provider: local.size ? `${web.provider} + NutriVision reference table` : web.provider,
    foods: list
      .map((food) => local.get(food.name.toLowerCase()) || byName.get(food.name.toLowerCase()) || null)
      .filter(Boolean),
  }
}
