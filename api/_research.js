/**
 * Web research for a photographed plate.
 *
 * The vision pass names the food and reads its composition. This module asks
 * the web the next question: which published record matches that food, and what
 * does it say the food is made of and contains? Gemini answers with Google
 * Search grounding when the key and model support it; if that is unavailable
 * the same question is answered from two keyless public sources (Wikipedia for
 * the identity and Open Food Facts for per-100 g nutrients), so the research
 * stage degrades instead of disappearing.
 *
 * Server only: the key stays in the function's environment.
 */

import { candidateText, generateContent, timeoutSignal } from './_google.js'

const RESEARCH_MODEL = () => process.env.GEMINI_RESEARCH_MODEL || process.env.GEMINI_MODEL || 'gemini-2.5-flash'

// How long a refused search grounding is remembered for, so the next scans do
// not each rediscover it.
const GROUNDING_RETRY_MS = 10 * 60 * 1000
let groundingBlockedUntil = 0

// The research stage is the slow half of a scan. Capped short, with the keyless
// sources looked up alongside it, so a slow model cannot hold the scan open.
const TIMEOUT_MS = 14_000

const cleanText = (value, max = 400) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''

const httpUrl = (value) => {
  const url = cleanText(value, 800)
  return /^https?:\/\//i.test(url) ? url : ''
}

/**
 * The name as the photo reading wrote it, then the same food without the way it
 * was cooked or cut. A published record for "Grilled salmon fillet" is usually
 * filed under "Salmon", so searching only the exact phrase finds nothing.
 */
function nameVariants(name) {
  const base = cleanText(name, 60)
  if (!base) return []
  const variants = [base]
  const simple = base
    .replace(
      /\b(grilled|griddled|roasted|baked|fried|deep-fried|pan-fried|boiled|steamed|cooked|raw|smoked|dried|fresh|homemade|seasoned|sliced|chopped|mashed|toasted|plain|mixed)\b/gi,
      ' ',
    )
    .replace(/\b(fillet|filet|breast|thigh|steak|cutlet|pieces?|slices?|bowl|dish)\b/gi, ' ')
    .replace(/[,\-–]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (simple && simple.toLowerCase() !== base.toLowerCase()) variants.push(simple)
  const head = (simple || base).split(' ')[0]
  if (head && head.length > 2 && !variants.some((row) => row.toLowerCase() === head.toLowerCase())) {
    variants.push(head)
  }
  return variants.slice(0, 3)
}

function prompt(foods) {
  const list = foods
    .map((food, index) => `${index + 1}. "${food.name}"${food.grams ? ` — about ${food.grams} g in the photo` : ''}`)
    .join('\n')

  return `A photograph of a meal was analysed and the foods below were identified. Use Google Search to find, for each one, the best-matching food record published on the web, what that food is made of, and its nutrients per 100 g.

Foods:
${list}

Return ONLY a JSON object — no prose, no markdown fences — in exactly this shape:
{"foods":[{"name":"one of the names above, unchanged","match":{"title":"the page title of the best match","url":"https://…","summary":"one or two sentences on what the food is","confidence":"high|medium|low"},"ingredients":["ingredient"],"nutrients":[{"name":"Vitamin C","amount":8.7,"unit":"mg","percentDailyValue":10}],"sources":[{"title":"page title","url":"https://…"}]}]}

Rules:
- Only report pages and figures you actually found in the search results; never invent a URL, an ingredient or a number.
- The page you match must be about that same food, not a product that merely contains it (a banana, not a banana-flavoured drink). If the only pages you find are about something else, return an empty "match" and empty arrays.
- Figures must be taken from the matched page for that food itself, never averaged across several different foods or filled in from memory.
- "nutrients" are per 100 g of the food, using mg, µg or g as appropriate; percentDailyValue is against the US FDA Daily Value for a 2,000 kcal diet.
- "ingredients" are the components of the dish as its standard preparation is described, not brands or packaging.
- If a food has no usable match, give it an empty "match" object {} and empty arrays rather than guessing.
- Keep each summary under 300 characters and list at most 14 ingredients and 14 nutrients.`
}

/** First balanced JSON object in a block of text, or null. */
function extractJson(text) {
  const source = String(text || '')
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(source)
  const candidate = fenced ? fenced[1] : source
  const start = candidate.indexOf('{')
  if (start === -1) return null
  let depth = 0
  let inString = false
  let escaped = false
  for (let i = start; i < candidate.length; i += 1) {
    const char = candidate[i]
    if (inString) {
      if (escaped) escaped = false
      else if (char === '\\') escaped = true
      else if (char === '"') inString = false
      continue
    }
    if (char === '"') inString = true
    else if (char === '{') depth += 1
    else if (char === '}') {
      depth -= 1
      if (depth === 0) {
        try {
          return JSON.parse(candidate.slice(start, i + 1))
        } catch {
          return null
        }
      }
    }
  }
  return null
}

function cleanIngredientNames(rows) {
  if (!Array.isArray(rows)) return []
  return rows
    .map((row) => (typeof row === 'string' ? row : row?.name))
    .map((name) => cleanText(name, 80))
    .filter(Boolean)
    .slice(0, 14)
}

function cleanNutrients(rows) {
  if (!Array.isArray(rows)) return []
  return rows
    .filter((row) => row && typeof row === 'object')
    .map((row) => {
      const amount = Number(row.amount)
      return {
        name: cleanText(row.name, 60),
        amount: Number.isFinite(amount) ? Math.round(amount * 1000) / 1000 : null,
        unit: cleanText(row.unit, 12) || 'mg',
        percentDailyValue: Number.isFinite(Number(row.percentDailyValue))
          ? Math.round(Number(row.percentDailyValue))
          : null,
      }
    })
    .filter((row) => row.name && row.amount !== null)
    .slice(0, 14)
}

function cleanSources(rows) {
  if (!Array.isArray(rows)) return []
  const seen = new Set()
  const out = []
  for (const row of rows) {
    const url = httpUrl(row?.url)
    if (!url || seen.has(url)) continue
    seen.add(url)
    out.push({ title: cleanText(row?.title, 120) || new URL(url).hostname, url })
    if (out.length >= 6) break
  }
  return out
}

function normaliseResearch(raw, foods) {
  const byName = new Map()
  const entries = Array.isArray(raw?.foods) ? raw.foods : []
  for (const entry of entries) {
    const key = cleanText(entry?.name, 120).toLowerCase()
    if (!key) continue
    byName.set(key, entry)
  }

  return foods.map((food) => {
    const key = String(food.name || '').toLowerCase()
    const entry = byName.get(key) || byName.get(cleanText(food.name, 120).toLowerCase()) || null
    const match = entry?.match || {}
    const matchUrl = httpUrl(match.url)
    const matchTitle = cleanText(match.title, 160)
    return {
      name: food.name,
      match: matchUrl || matchTitle
        ? {
            title: matchTitle || new URL(matchUrl).hostname,
            url: matchUrl,
            summary: cleanText(match.summary, 320),
            confidence: ['high', 'medium', 'low'].includes(match.confidence) ? match.confidence : 'medium',
          }
        : null,
      ingredients: cleanIngredientNames(entry?.ingredients),
      nutrients: cleanNutrients(entry?.nutrients),
      sources: cleanSources(entry?.sources),
    }
  })
}

/** Ask Gemini, with Google Search grounding, to research each food. */
async function geminiResearch(foods, { apiKey, model, signal }) {
  const { response, text: bodyText, payload } = await generateContent({
    apiKey,
    model,
    signal,
    timeoutMs: TIMEOUT_MS,
    body: {
      contents: [{ role: 'user', parts: [{ text: prompt(foods) }] }],
      tools: [{ google_search: {} }],
      generationConfig: { temperature: 0.2 },
    },
  })

  if (!response.ok) {
    const error = new Error(`Web research returned ${response.status}.`)
    error.status = response.status
    error.detail = (bodyText || '').slice(0, 300)
    throw error
  }

  const candidate = payload?.candidates?.[0]
  const text = candidateText(payload)
  const parsed = extractJson(text)
  if (!parsed) {
    const error = new Error('Web research returned no readable result.')
    error.status = 502
    throw error
  }

  // Grounding metadata is the authoritative record of which pages were read.
  const grounding = candidate?.groundingMetadata?.groundingChunks || []
  const found = grounding
    .map((chunk) => ({ title: cleanText(chunk?.web?.title, 120), url: httpUrl(chunk?.web?.uri) }))
    .filter((row) => row.url)

  const researched = normaliseResearch(parsed, foods)
  if (found.length) {
    for (const entry of researched) {
      if (!entry.sources.length) entry.sources = cleanSources(found)
    }
  }

  return {
    provider: 'Google Search',
    model: payload?.modelVersion || model,
    foods: researched,
  }
}

/**
 * Second attempt: the same research without the search tool. Some models and
 * keys reject grounding outright, so the reference answer is asked for
 * directly instead of losing the stage.
 */
async function geminiKnowledge(foods, { apiKey, model, signal }) {
  const { response, payload } = await generateContent({
    apiKey,
    model,
    signal,
    timeoutMs: TIMEOUT_MS,
    body: {
      contents: [
        {
          role: 'user',
          parts: [
            {
              text:
                prompt(foods) +
                '\n\nGoogle Search is not available for this request: answer from published food-composition references you know, and still give the page URL you are drawing on for each food.',
            },
          ],
        },
      ],
      generationConfig: { temperature: 0.15 },
    },
  })

  if (!response.ok) {
    const error = new Error(`Reference research returned ${response.status}.`)
    error.status = response.status
    throw error
  }

  const text = candidateText(payload)
  const parsed = extractJson(text)
  if (!parsed) {
    const error = new Error('Reference research returned no readable result.')
    error.status = 502
    throw error
  }

  return {
    provider: 'Gemini reference',
    model: payload?.modelVersion || model,
    foods: normaliseResearch(parsed, foods),
  }
}

async function wikiSummary(name, { signal }) {
  const attempts = nameVariants(name).flatMap((variant) => [variant, `${variant} (food)`])
  for (const attempt of attempts) {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(attempt)}?redirect=true`
    try {
      const response = await fetch(url, {
        signal: timeoutSignal(signal, 8000),
        headers: { Accept: 'application/json' },
      })
      if (!response.ok) continue
      const page = await response.json()
      if (!page?.extract || page.type === 'disambiguation') continue
      return {
        title: cleanText(page.title, 160) || attempt,
        url: httpUrl(page.content_urls?.desktop?.page),
        summary: cleanText(page.extract, 320),
      }
    } catch {
      // Try the next phrasing, then fall through to no Wikipedia match.
    }
  }
  return null
}

const OFF_FIELDS = [
  'product_name',
  'brands',
  'ingredients_text_en',
  'ingredients_text',
  'nutriments',
  'code',
].join(',')

async function openFoodFacts(name, { signal }) {
  // Open Food Facts answers 503 under load; one quick retry is usually enough.
  let lastError = null
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await fetchOffProduct(name, { signal })
    } catch (error) {
      lastError = error
      if (signal?.aborted) throw error
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
  }
  throw lastError
}

async function fetchOffProduct(name, { signal }) {
  for (const term of nameVariants(name)) {
    const product = await searchOffProduct(term, { signal })
    if (product) return product
  }
  return null
}

async function searchOffProduct(term, { signal }) {
  const url =
    'https://world.openfoodfacts.org/api/v2/search?search_terms=' +
    encodeURIComponent(term) +
    `&fields=${OFF_FIELDS}&page_size=5&sort_by=popularity_key`

  const response = await fetch(url, {
    signal: timeoutSignal(signal, 10_000),
    headers: { Accept: 'application/json', 'User-Agent': 'NutriVision/1.0 (food research)' },
  })
  if (!response.ok) throw new Error(`Open Food Facts returned ${response.status}.`)
  const payload = await response.json()
  const products = Array.isArray(payload?.products) ? payload.products : []
  // A search for a fruit also returns foods merely flavoured with it, and those
  // products' ingredient lists would be wrong for the food itself. Only a
  // product whose name starts with the food (or contains it whole) is used.
  const wanted = cleanText(term, 60).toLowerCase()
  const head = wanted.split(/\s+/)[0] || ''
  const product = products.find((row) => {
    if (!row?.product_name || !row?.nutriments) return false
    const title = String(row.product_name).toLowerCase()
    return title.startsWith(head) || title.includes(wanted)
  })
  if (!product) return null

  const nutriments = product.nutriments || {}
  const rows = [
    ['Energy', nutriments['energy-kcal_100g'], 'kcal'],
    ['Protein', nutriments.proteins_100g, 'g'],
    ['Carbs', nutriments.carbohydrates_100g, 'g'],
    ['Fat', nutriments.fat_100g, 'g'],
    ['Fibre', nutriments.fiber_100g, 'g'],
    ['Sugar', nutriments.sugars_100g, 'g'],
    ['Salt', nutriments.salt_100g, 'g'],
    ['Sodium', nutriments.sodium_100g, 'mg'],
  ]

  return {
    title: cleanText([product.product_name, product.brands].filter(Boolean).join(' · '), 160),
    url: product.code ? `https://world.openfoodfacts.org/product/${product.code}` : 'https://world.openfoodfacts.org',
    summary: 'Per-100 g figures published by Open Food Facts for the closest matching product.',
    ingredients: cleanIngredientNames(
      String(product.ingredients_text_en || product.ingredients_text || '')
        .split(/[,;]/)
        .map((part) => part.replace(/[_.*]/g, '').trim()),
    ),
    nutrients: cleanNutrients(
      rows
        .filter(([, amount, unit]) => Number.isFinite(Number(amount)))
        .map(([label, amount, unit]) => ({
          name: label,
          // Sodium is published in grams; the interface shows it in mg.
          amount: unit === 'mg' ? Number(amount) * 1000 : Number(amount),
          unit,
        })),
    ),
  }
}

/** Keyless fallback: Wikipedia for the identity, Open Food Facts for figures. */
async function publicResearch(foods, { signal }) {
  const researched = []
  for (const food of foods) {
    const [wiki, off] = await Promise.allSettled([
      wikiSummary(food.name, { signal }),
      openFoodFacts(food.name, { signal }),
    ])
    const wikiValue = wiki.status === 'fulfilled' ? wiki.value : null
    const offValue = off.status === 'fulfilled' ? off.value : null

    const sources = []
    if (wikiValue?.url) sources.push({ title: wikiValue.title, url: wikiValue.url })
    if (offValue?.url) sources.push({ title: offValue.title, url: offValue.url })

    researched.push({
      name: food.name,
      match: wikiValue || (offValue ? { ...offValue } : null),
      ingredients: offValue?.ingredients || [],
      nutrients: offValue?.nutrients || [],
      sources,
    })
  }

  return {
    provider: 'Wikipedia + Open Food Facts',
    model: null,
    foods: researched,
  }
}

/**
 * Research the identified foods on the web.
 * @param {Array<{name: string, grams?: number}>} foods
 * @param {{apiKey?: string, model?: string, signal?: AbortSignal}} options
 */
export async function researchFoods(foods, { apiKey, model, signal } = {}) {
  const list = (Array.isArray(foods) ? foods : [])
    .filter((food) => food && typeof food.name === 'string' && food.name.trim())
    .slice(0, 5)
    .map((food) => ({
      name: food.name.trim().slice(0, 120),
      grams: Number.isFinite(Number(food.grams)) ? Math.round(Number(food.grams)) : null,
    }))

  if (!list.length) {
    const error = new Error('Send the identified foods to research.')
    error.status = 400
    error.code = 'no_foods'
    throw error
  }

  // The keyless sources are started first and run alongside Gemini. If the
  // grounded lookup is slow, rate-limited or unsupported, its answer is already
  // waiting instead of costing a second full round trip after it.
  const publicAttempt = publicResearch(list, { signal }).catch(() => null)

  if (apiKey) {
    const chosen = model || RESEARCH_MODEL()
    let keyRejected = false

    if (Date.now() >= groundingBlockedUntil) {
      try {
        const result = await geminiResearch(list, { apiKey, model: chosen, signal })
        return { ...result, researchedAt: new Date().toISOString() }
      } catch (error) {
        if (signal?.aborted) throw error
        keyRejected = error?.status === 401 || error?.status === 403
        // Search grounding has its own quota, and a key can be out of it while
        // plain generation still works. Remember that for a while so later
        // scans skip straight to the reference answer instead of paying for a
        // request that is going to be refused.
        if (!keyRejected) groundingBlockedUntil = Date.now() + GROUNDING_RETRY_MS
      }
    }

    if (!keyRejected) {
      try {
        const result = await geminiKnowledge(list, { apiKey, model: chosen, signal })
        return { ...result, researchedAt: new Date().toISOString() }
      } catch (error) {
        // A model that cannot answer without the search tool, a blocked prompt
        // or a busy service all land here: the public sources still answer.
        if (signal?.aborted) throw error
      }
    }
  }

  const fallback = await publicAttempt
  if (!fallback) {
    const error = new Error('The web sources could not be reached for this scan.')
    error.status = 502
    error.code = 'upstream'
    throw error
  }
  const matched = fallback.foods.some(
    (food) => food.match || food.ingredients.length || food.nutrients.length,
  )
  if (!matched) {
    const error = new Error('No web record matched the foods in this photo.')
    error.status = 422
    error.code = 'no_match'
    throw error
  }
  return { ...fallback, researchedAt: new Date().toISOString() }
}
