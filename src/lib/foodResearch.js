/**
 * Client for the web research stage.
 *
 * The scanner has two questions about a photo: what is on the plate (the photo
 * analysis) and what the web says that food is made of and contains (this
 * module). The second is asked about the names the first returned, and the two
 * answers are merged here so one panel can show both without either overwriting
 * the other.
 */

const ENDPOINT = '/api/research-food'

const MESSAGES = {
  no_foods: 'There were no identified foods to research.',
  no_match: 'No web record matched the food in this photo.',
}

export class FoodResearchError extends Error {
  constructor(message, { status = 0, code = 'unknown' } = {}) {
    super(message)
    this.name = 'FoodResearchError'
    this.status = status
    this.code = code
  }
}

const norm = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/**
 * Look the identified foods up on the web.
 * @param {Array<{name: string, grams?: number}>} foods
 * @returns {Promise<{provider: string, model: string|null, foods: Array, researchedAt: string}>}
 */
export async function researchFoods(foods, { signal } = {}) {
  const list = (Array.isArray(foods) ? foods : [])
    .filter((food) => food && typeof food.name === 'string' && food.name.trim())
    .slice(0, 5)
    .map((food) => ({ name: food.name.trim(), grams: food.grams ?? null }))
  if (!list.length) throw new FoodResearchError(MESSAGES.no_foods, { code: 'no_foods' })

  let response
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ foods: list }),
      signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new FoodResearchError(
      'The web check could not be reached. Check your connection and try again.',
      { code: 'network' },
    )
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const code = payload?.code || 'unknown'
    throw new FoodResearchError(
      MESSAGES[code] || payload?.error || `The web check failed (${response.status}).`,
      { status: response.status, code },
    )
  }
  if (!payload || !Array.isArray(payload.foods)) {
    throw new FoodResearchError('The web check returned a result that could not be read.', {
      code: 'unreadable',
    })
  }
  return payload
}

/** Ingredient names the photo reading already listed, so the web cannot double them up. */
function alreadyNamed(food, name) {
  const target = norm(name)
  if (!target) return true
  return (food.ingredients || []).some((row) => {
    const existing = norm(row.name)
    return existing === target || existing.includes(target) || target.includes(existing)
  })
}

/**
 * Combine the photo analysis with its web research.
 *
 * The analysis stays the source of the portion and its figures — it measured
 * *this* plate. The web record is attached alongside it: which published entry
 * matched, what it lists as ingredients that the reading missed, and its
 * per-100 g nutrients for comparison.
 */
export function mergeResearch(analysis, research) {
  if (!analysis?.foods?.length) return analysis
  if (!research?.foods?.length) {
    return { ...analysis, web: { provider: research?.provider || null, status: 'unavailable', foods: [] } }
  }

  const byName = new Map(research.foods.map((entry) => [norm(entry.name), entry]))
  const matched = []

  const foods = analysis.foods.map((food, index) => {
    const entry = byName.get(norm(food.name)) || research.foods[index] || null
    if (!entry) return food

    const ingredients = (entry.ingredients || [])
      .map((row) => (typeof row === 'string' ? row : row?.name))
      .filter((name) => name && !alreadyNamed(food, name))
      .slice(0, 10)

    const web = {
      provider: research.provider || null,
      match: entry.match || null,
      ingredients,
      // Per-100 g figures from the web, kept apart from the portion values.
      nutrients: (entry.nutrients || []).slice(0, 10),
      sources: entry.sources || [],
    }

    if (web.match || web.nutrients.length || web.sources.length) matched.push(food.name)
    return { ...food, web }
  })

  // One de-duplicated list of every page the research read.
  const seen = new Set()
  const sources = []
  for (const food of foods) {
    for (const source of food.web?.sources || []) {
      if (!source?.url || seen.has(source.url)) continue
      seen.add(source.url)
      sources.push(source)
    }
  }

  return {
    ...analysis,
    foods,
    web: {
      provider: research.provider || null,
      model: research.model || null,
      researchedAt: research.researchedAt || null,
      status: matched.length ? 'ready' : 'no-match',
      matched,
      sources,
    },
  }
}

/** The compact record a saved meal keeps, so the dashboard can show it later. */
export function researchForMeal(analysis) {
  const web = analysis?.web
  if (!web || web.status !== 'ready' || !analysis?.foods?.length) return null
  const foods = analysis.foods
    .filter((food) => food.web && (food.web.match || food.web.ingredients.length))
    .slice(0, 6)
    .map((food) => ({
      name: food.name,
      title: food.web.match?.title || null,
      url: food.web.match?.url || null,
      summary: food.web.match?.summary ? food.web.match.summary.slice(0, 220) : null,
      ingredients: (food.web.ingredients || []).slice(0, 8),
      sources: (food.web.sources || []).slice(0, 3),
    }))
  if (!foods.length) return null
  return { provider: web.provider, sources: (web.sources || []).slice(0, 6), foods }
}
