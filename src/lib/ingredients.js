import { DISH_INGREDIENTS } from '../data/dishIngredients.js'

/**
 * Ingredient helpers.
 *
 * The dish classifier names a dish; this module turns that name into the
 * ingredient composition of its standard preparation and flags the allergens
 * those ingredients imply. Nothing here invents an ingredient that is not part
 * of the reference recipe, and a food with no reference entry simply has no
 * ingredient list.
 */

const RULES = [
  {
    label: 'Gluten',
    pattern:
      /wheat|flour|bread|bun\b|pasta|spaghetti|macaroni|noodle|tortilla|couscous|phyllo|pastry|dough|crouton|muffin|pancake|biscuit|breadcrumb|wafer|cake\b|pie\b/i,
    except: /almond flour|rice noodle|rice paper|corn tortilla/i,
  },
  { label: 'Milk', pattern: /milk|cream|cheese|butter|yoghurt|yogurt|mozzarella|parmesan|cheddar|gruyere|mascarpone|bechamel|ghee|feta|ricotta|halloumi|paneer/i, except: /coconut milk|almond milk|soy milk|oat milk/i },
  { label: 'Egg', pattern: /egg|mayonnaise|aioli/i },
  { label: 'Fish', pattern: /fish|salmon|anchovy|cod\b|tuna|mackerel|sardine|dashi/i },
  { label: 'Shellfish', pattern: /shrimp|prawn|lobster|crab|clam|squid|mussel|scallop|oyster|calamari/i },
  { label: 'Tree nuts', pattern: /walnut|almond|cashew|pistachio|hazelnut|pecan|pine nut/i },
  { label: 'Peanuts', pattern: /peanut/i },
  { label: 'Soy', pattern: /soy|tofu|edamame|miso/i },
  { label: 'Sesame', pattern: /sesame|tahini/i },
  { label: 'Mustard', pattern: /mustard/i },
  { label: 'Celery', pattern: /celery/i },
]

const ALLERGEN_ORDER = RULES.map((rule) => rule.label)

/**
 * The ingredients of a dish scaled to the portion on the plate.
 * @param {string} foodId
 * @param {number} grams portion weight in grams
 * @param {string} [fallbackName] used when the dish has no reference recipe
 * @returns {Array<{name: string, grams: number, share: number}>}
 */
export function ingredientsFor(foodId, grams = 0, fallbackName = '') {
  const rows = DISH_INGREDIENTS[foodId]
  if (!rows || !rows.length) {
    if (!fallbackName) return []
    return [{ name: fallbackName, grams: Math.max(1, Math.round(grams)), share: 100 }]
  }
  return rows.map(([name, share]) => ({
    name,
    share,
    grams: Math.max(1, Math.round((grams * share) / 100)),
  }))
}

/** Allergens implied by a dish's reference ingredients. */
export function allergensFor(foodId) {
  const rows = DISH_INGREDIENTS[foodId]
  if (!rows) return []
  const found = new Set()
  for (const [name] of rows) {
    for (const rule of RULES) {
      if (rule.except && rule.except.test(name)) continue
      if (rule.pattern.test(name)) found.add(rule.label)
    }
  }
  return ALLERGEN_ORDER.filter((label) => found.has(label))
}

/** Allergens implied by a plain list of ingredient names. */
export function allergensForIngredients(names = []) {
  const found = new Set()
  for (const raw of names) {
    const name = String(raw || '')
    for (const rule of RULES) {
      if (rule.except && rule.except.test(name)) continue
      if (rule.pattern.test(name)) found.add(rule.label)
    }
  }
  return ALLERGEN_ORDER.filter((label) => found.has(label))
}

/** Every distinct ingredient across a set of meal items, with total grams. */
export function ingredientsForItems(items = []) {
  const map = new Map()
  for (const item of items) {
    const list = item.ingredients?.length ? item.ingredients : ingredientsFor(item.foodId, item.grams, item.name)
    for (const ingredient of list) {
      const key = ingredient.name.toLowerCase()
      const existing = map.get(key)
      if (existing) existing.grams += ingredient.grams
      else map.set(key, { name: ingredient.name, grams: ingredient.grams })
    }
  }
  return [...map.values()].sort((a, b) => b.grams - a.grams)
}

/** Every allergen across a set of meal items. */
export function allergensForItems(items = []) {
  const found = new Set()
  for (const item of items) {
    const list = item.allergens?.length ? item.allergens : allergensFor(item.foodId)
    for (const allergen of list) found.add(allergen)
  }
  return ALLERGEN_ORDER.filter((label) => found.has(label))
}

/** Attach ingredient composition and allergens to a scanned or manual item. */
export function withIngredients(item) {
  return {
    ...item,
    // A photo reading already carries the ingredients it saw; keep those rather
    // than replacing them with the reference recipe of a similar dish.
    ingredients: item.ingredients?.length
      ? item.ingredients
      : ingredientsFor(item.foodId, item.grams, item.name),
    allergens: item.allergens?.length ? item.allergens : allergensFor(item.foodId),
  }
}
