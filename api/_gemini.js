/**
 * Gemini photo analysis for NutriVision.
 *
 * This module runs on the server only (Vercel function + the local dev
 * middleware). The API key must never reach the browser, so the client talks to
 * /api/analyze-food and this file holds the only code that sees the key.
 *
 * Accuracy: the model is asked for the published composition of the food per
 * 100 g and the portion weight, not just for the portion's totals. The portion
 * figures shown in the app are then computed here by scaling that reference,
 * which removes the model's own arithmetic from the numbers a person reads, and
 * a mass/energy check rejects values that could not be true. A food in the
 * app's reference table keeps that table's published record instead.
 *
 * Speed: the reply is the slow part of a scan, at roughly 170 generated tokens a
 * second, so the schema asks only for what the app cannot work out itself. The
 * model writes the per-100 g record once and skips the portion totals, the
 * daily-value percentages and the long source strings, and it writes compact
 * JSON. A four-food plate is about a third of the tokens it used to be.
 */

import { candidateText, generateContent } from './_google.js'
import { matchReference, referenceNames } from './_referenceFoods.js'

// The measured default. On the same four-food plate, gemini-3.1-flash-lite
// answered in about 2.5 s while gemini-3.5-flash-lite took 9–26 s, because its
// capacity was congested. Both read the plate correctly, so the fast one wins.
export const DEFAULT_MODEL = 'gemini-3.1-flash-lite'
// Used for one retry when the fast model's capacity is briefly unavailable.
export const FALLBACK_MODEL = 'gemini-3.5-flash-lite'

// A photo reading that takes longer than this is a failure, not a slow success:
// the scanner would rather retry than leave the user waiting indefinitely.
const ANALYSIS_TIMEOUT_MS = 20_000

const NUMBER = { type: 'number' }
const OPTIONAL_NUMBER = { type: 'number', nullable: true }

// No percentDailyValue: the interface can show the published amount, and the
// extra field per row costs generation time on every scan.
const NUTRIENT_ITEM = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    amount: NUMBER,
    unit: { type: 'string' },
  },
  required: ['name', 'amount', 'unit'],
}

// The published composition of the food itself, per 100 g. This is the part the
// app trusts: the portion values are derived from it.
const PER_100_G = {
  type: 'object',
  properties: {
    kcal: NUMBER,
    protein: NUMBER,
    carbs: NUMBER,
    fat: NUMBER,
    fiber: OPTIONAL_NUMBER,
    sugar: OPTIONAL_NUMBER,
    salt: OPTIONAL_NUMBER,
    sodium: OPTIONAL_NUMBER,
    water: OPTIONAL_NUMBER,
  },
  required: ['kcal', 'protein', 'carbs', 'fat'],
}

export const SCHEMA = {
  type: 'object',
  properties: {
    foods: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
          reference: { type: 'string' },
          estimatedGrams: NUMBER,
          confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          per100g: PER_100_G,
          ingredients: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                grams: OPTIONAL_NUMBER,
              },
              required: ['name'],
            },
          },
          vitamins: { type: 'array', items: NUTRIENT_ITEM },
          minerals: { type: 'array', items: NUTRIENT_ITEM },
        },
        required: [
          'name',
          'estimatedGrams',
          'confidence',
          'per100g',
          'ingredients',
          'vitamins',
          'minerals',
        ],
      },
    },
    notes: { type: 'string' },
  },
  required: ['foods'],
  propertyOrdering: ['foods', 'notes'],
}

export const PROMPT = `You are a food-composition analyst. Look at this photograph of food and report what is actually visible.

Rules:
- Identify the food exactly. Name the specific dish or variety a person would order or shop for ("Margherita pizza", "grilled salmon fillet", "chicken biryani"), never a broad category ("pizza", "fish", "rice dish") when the photo shows more. If the packaging or the plate makes the exact product clear, use that name. Use the common English name that matches how the food appears in USDA FoodData Central composition data, so the figures below describe the same food you named.
- List each distinct food on the plate as its own entry in "foods", most prominent first, at most five entries. Do not add foods that are not visible.
- Estimate the portion weight in grams for each food from the visual cues (plate size, cutlery, the food itself). Use a realistic serving if the scale is impossible to judge.
- "reference": the published composition source for those figures, in at most six words ("USDA FDC", "IFCT 2017"). It must describe the food you named, not a similar one.
- "per100g": that source's composition for 100 g of the food: kcal, protein/carbs/fat/fiber/sugar (g), salt (g), sodium (mg), water (g). Use the published values for the food itself, not a rough estimate from its ingredients, and not a branded product unless the photo shows that product.
- Do not output portion figures: this app scales "per100g" to estimatedGrams itself, so writing them again only makes the answer arrive later.
- "ingredients": at most four components of the dish as visible or as its standard preparation, each with the grams it contributes to the portion. Keep the grams summing roughly to estimatedGrams.
- "vitamins" and "minerals": at most three each, the micronutrients the food is a meaningful source of, with the amount for the portion and its unit (mg, µg, IU). A short list answered quickly is better than a long one that arrives late.
- "description": at most twelve words.
- "confidence": how sure you are of the identification, per food.
- These common foods have a fixed reference record in this app: ${referenceNames().join(', ')}. When the photo shows one of them, use that exact name (for example "Sambar", not "lentil soup"), so its published figures are used.
- "notes": one or two sentences on anything that limits accuracy (hidden ingredients, sauces, uncertain scale). Leave it empty if nothing applies.
- Never invent values. If a figure is genuinely unknown, omit it rather than guessing zero.
- Write the JSON as one line: no line breaks, no indentation, no space after a colon or a comma. The compact form halves the tokens, and the tokens are what the user waits for.
- Decide first whether the photo actually shows edible food. A person, an animal, a room, a document, a screenshot, a drawing, packaging, an empty plate or any other object is not food: return an empty "foods" array and explain in "notes" what the photo really shows. Never name a dish from the plate, the table, the setting or the person — only from food you can actually see.`

function clampNumber(value, { min = 0, max = 1_000_000 } = {}) {
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  return Math.min(max, Math.max(min, n))
}

function round(value, digits = 1) {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

function cleanNumber(value, digits = 1, max) {
  const n = clampNumber(value, { max })
  return n === null ? null : round(n, digits)
}

function cleanList(rows, { nutrients = false } = {}) {
  if (!Array.isArray(rows)) return []
  const seen = new Set()
  return rows
    .filter((row) => row && typeof row.name === 'string' && row.name.trim())
    .slice(0, nutrients ? 6 : 10)
    .map((row) => {
      const name = row.name.trim().slice(0, 120)
      if (!nutrients) {
        return { name, grams: cleanNumber(row.grams, 0, 100000) }
      }
      return {
        name,
        amount: cleanNumber(row.amount, 3, 1_000_000) ?? 0,
        unit: typeof row.unit === 'string' && row.unit.trim() ? row.unit.trim().slice(0, 12) : 'mg',
        percentDailyValue: cleanNumber(row.percentDailyValue, 0, 100000),
      }
    })
    // A micronutrient repeated by the model counts once.
    .filter((row) => {
      const key = row.name.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    // A nutrient reported as zero or less tells the reader nothing.
    .filter((row) => !nutrients || row.amount > 0)
}

/** The published per-100 g record, cleaned and checked for physical sense. */
function per100Record(raw) {
  if (!raw || typeof raw !== 'object') return null
  const record = {
    kcal: cleanNumber(raw.kcal, 0, 900),
    protein: cleanNumber(raw.protein, 1, 100),
    carbs: cleanNumber(raw.carbs, 1, 100),
    fat: cleanNumber(raw.fat, 1, 100),
    fiber: cleanNumber(raw.fiber, 1, 100),
    sugar: cleanNumber(raw.sugar, 1, 100),
    salt: cleanNumber(raw.salt, 2, 100),
    sodium: cleanNumber(raw.sodium, 1, 60000),
    water: cleanNumber(raw.water, 1, 100),
  }
  if (record.kcal === null && record.protein === null && record.carbs === null && record.fat === null) {
    return null
  }
  const value = {
    kcal: record.kcal ?? 0,
    protein: record.protein ?? 0,
    carbs: record.carbs ?? 0,
    fat: record.fat ?? 0,
    fiber: record.fiber,
    sugar: record.sugar,
    salt: record.salt,
    sodium: record.sodium,
    water: record.water,
  }
  return physicallyPossible(value, 100)
}

/**
 * Reject impossible figures: the macros of a food cannot weigh more than the
 * food, and the stated energy has to agree with the macros (Atwater factors,
 * 4/4/9 kcal per gram). A value that fails is corrected from the macros rather
 * than dropped, because the macros are the measurement and the energy is derived.
 */
function physicallyPossible(values, grams) {
  const out = { ...values }
  const macros = ['protein', 'carbs', 'fat']
  const macroSum = macros.reduce((total, key) => total + (Number(out[key]) || 0), 0)
  if (grams > 0 && macroSum > grams * 1.02) {
    const scale = grams / macroSum
    for (const key of macros) out[key] = round((Number(out[key]) || 0) * scale, 1)
  }
  const atwater =
    (Number(out.protein) || 0) * 4 + (Number(out.carbs) || 0) * 4 + (Number(out.fat) || 0) * 9
  const kcal = Number(out.kcal) || 0
  if (atwater > 0 && (kcal <= 0 || Math.abs(kcal - atwater) / atwater > 0.25)) {
    // 25% keeps room for fibre, alcohol and rounding, while catching a figure
    // that is off by a factor rather than by a few percent.
    out.kcal = Math.round(atwater)
  }
  if (grams > 0 && out.water !== null && out.water !== undefined) {
    out.water = Math.min(out.water, Math.round(grams))
  }
  return out
}

/** Scale the published per-100 g record to the portion that was photographed. */
function portionFrom(per100, grams) {
  if (!per100 || !(grams > 0)) return null
  const factor = grams / 100
  return {
    kcal: Math.round(per100.kcal * factor),
    protein: round(per100.protein * factor, 1),
    carbs: round(per100.carbs * factor, 1),
    fat: round(per100.fat * factor, 1),
    fiber: per100.fiber === null ? null : round(per100.fiber * factor, 1),
    sugar: per100.sugar === null ? null : round(per100.sugar * factor, 1),
    salt: per100.salt === null ? null : round(per100.salt * factor, 2),
    sodium: per100.sodium === null || per100.sodium === undefined ? null : Math.round(per100.sodium * factor),
    water: per100.water === null || per100.water === undefined ? null : round(per100.water * factor, 1),
  }
}

/** Keep only the fields the interface renders, with sane numbers. */
function normalise(raw) {
  const foods = Array.isArray(raw?.foods) ? raw.foods : []
  const seen = new Set()
  return {
    foods: foods
      .filter((food) => food && typeof food.name === 'string' && food.name.trim())
      .map((food) => {
        const name = food.name.trim().slice(0, 120)
        // The same dish reported twice would double every total.
        const key = name.toLowerCase()
        return { food, name, key }
      })
      .filter(({ key }) => {
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .slice(0, 5)
      .map(({ food, name }) => {
        const grams = cleanNumber(food.estimatedGrams, 0, 20000) || 0
        // A food in the app's reference table keeps that published record, so
        // the same dish always reports the same figures instead of a fresh
        // estimate from the model each time.
        const table = matchReference(name)
        const per100g = table
          ? {
              ...table.per100,
              // Salt is what the table carries; sodium is salt ÷ 2.5.
              sodium: table.per100.sodium ?? Math.round((table.per100.salt || 0) * 400),
            }
          : per100Record(food.per100g)
        const portion = portionFrom(per100g, grams)

        // Anything the reference does not carry (sodium, water) comes from the
        // model's own reading of the portion.
        const values = {
          kcal: portion ? portion.kcal : cleanNumber(food.kcal, 0, 20000) || 0,
          protein: portion ? portion.protein : cleanNumber(food.protein, 1, 2000) || 0,
          carbs: portion ? portion.carbs : cleanNumber(food.carbs, 1, 2000) || 0,
          fat: portion ? portion.fat : cleanNumber(food.fat, 1, 2000) || 0,
          fiber: portion?.fiber ?? cleanNumber(food.fiber, 1, 500),
          sugar: portion?.sugar ?? cleanNumber(food.sugar, 1, 1000),
          salt: portion?.salt ?? cleanNumber(food.salt, 2, 500),
          sodium: portion?.sodium ?? cleanNumber(food.sodium, 0, 100000),
          water: portion?.water ?? cleanNumber(food.water, 1, 20000),
        }
        const checked = physicallyPossible(values, grams)

        const tableIngredients = table
          ? table.ingredients.map((row) => ({
              name: row.name,
              grams: grams > 0 ? Math.max(1, Math.round((grams * row.share) / 100)) : null,
            }))
          : []
        const ingredients = cleanList(food.ingredients)

        return {
          name,
          description: typeof food.description === 'string' ? food.description.trim().slice(0, 300) : '',
          reference: table
            ? table.source.title
            : typeof food.reference === 'string'
              ? food.reference.trim().slice(0, 200)
              : '',
          referenceFood: table ? table.name : null,
          estimatedGrams: grams,
          confidence: ['high', 'medium', 'low'].includes(food.confidence) ? food.confidence : 'medium',
          kcal: checked.kcal,
          protein: checked.protein,
          carbs: checked.carbs,
          fat: checked.fat,
          fiber: checked.fiber,
          sugar: checked.sugar,
          salt: checked.salt,
          sodium: checked.sodium,
          water: checked.water,
          per100g,
          ingredients: ingredients.length ? ingredients : tableIngredients,
          vitamins: cleanList(food.vitamins, { nutrients: true }),
          minerals: cleanList(food.minerals, { nutrients: true }),
        }
      }),
    notes: typeof raw?.notes === 'string' ? raw.notes.trim().slice(0, 600) : '',
  }
}

/** "data:image/jpeg;base64,xxx" -> { mimeType, data } */
export function parseDataUrl(dataUrl) {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''))
  if (!match) return null
  const base64 = match[2]
  // Gemini accepts roughly 20 MB inline; guard well below that.
  if (base64.length > 8_000_000) return null
  return { mimeType: match[1] === 'image/jpg' ? 'image/jpeg' : match[1], data: base64 }
}

/**
 * Ask Gemini to read the photograph.
 * @param {string} dataUrl base64 image data URL
 * @param {{apiKey: string, model?: string, signal?: AbortSignal}} options
 */
export async function analyseFoodPhoto(dataUrl, { apiKey, model = DEFAULT_MODEL, signal } = {}) {
  if (!apiKey) {
    const error = new Error('No Gemini API key is configured on the server.')
    error.status = 500
    error.code = 'no_api_key'
    throw error
  }
  const image = parseDataUrl(dataUrl)
  if (!image) {
    const error = new Error('The photo could not be read. Send a JPEG, PNG or WebP data URL.')
    error.status = 400
    error.code = 'bad_image'
    throw error
  }

  const ask = (chosen) =>
    generateContent({
      apiKey,
      model: chosen,
      signal,
      timeoutMs: ANALYSIS_TIMEOUT_MS,
      body: {
        contents: [
          {
            role: 'user',
            parts: [{ text: PROMPT }, { inline_data: { mime_type: image.mimeType, data: image.data } }],
          },
        ],
        generationConfig: {
          temperature: 0.15,
          responseMimeType: 'application/json',
          responseSchema: SCHEMA,
        },
      },
    })

  // A busy model is retried once on the fallback before the scan is told the
  // reading failed, so one overloaded instance does not cost the user the photo.
  let result = await ask(model)
  if ((result.response.status === 503 || result.response.status === 500) && model !== FALLBACK_MODEL) {
    result = await ask(FALLBACK_MODEL)
  }
  const { response, text: bodyText, payload } = result

  if (!response.ok) {
    let message = `The food analysis service returned ${response.status}.`
    try {
      const parsed = JSON.parse(bodyText)
      if (parsed?.error?.message) message = parsed.error.message
    } catch {
      // Non-JSON error body; keep the generic message.
    }
    // A rejected key is a configuration problem, not a busy service: say so
    // plainly instead of passing Google's wording through to the interface.
    const keyRejected = response.status === 401 || response.status === 403
    if (keyRejected) {
      message =
        'The Gemini API key on the server was rejected. Set a valid GEMINI_API_KEY and redeploy.'
    }
    const error = new Error(message)
    error.status = response.status === 429 ? 429 : 502
    error.code = keyRejected ? 'bad_api_key' : response.status === 429 ? 'rate_limited' : 'upstream'
    error.upstreamStatus = response.status
    throw error
  }

  const text = candidateText(payload)
  if (!text) {
    const blocked = payload?.promptFeedback?.blockReason
    const error = new Error(
      blocked
        ? `The photo was blocked by the analysis service (${blocked}).`
        : 'The analysis service returned no result for this photo.',
    )
    error.status = 422
    error.code = blocked ? 'blocked' : 'empty'
    throw error
  }

  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    const error = new Error('The analysis service returned a result that could not be read.')
    error.status = 502
    error.code = 'unreadable'
    throw error
  }

  const analysis = normalise(parsed)
  return {
    ...analysis,
    model: payload?.modelVersion || model,
    analysedAt: new Date().toISOString(),
  }
}
