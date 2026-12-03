/**
 * Gemini photo analysis for NutriVision.
 *
 * This module runs on the server only (Vercel function + the local dev
 * middleware). The API key must never reach the browser, so the client talks to
 * /api/analyze-food and this file holds the only code that sees the key.
 */

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'
export const DEFAULT_MODEL = 'gemini-3.5-flash-lite'

const NUMBER = { type: 'number' }
const OPTIONAL_NUMBER = { type: 'number', nullable: true }

const NUTRIENT_ITEM = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    amount: NUMBER,
    unit: { type: 'string' },
    percentDailyValue: OPTIONAL_NUMBER,
  },
  required: ['name', 'amount', 'unit'],
}

const SCHEMA = {
  type: 'object',
  properties: {
    foods: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
          estimatedGrams: NUMBER,
          confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          kcal: NUMBER,
          protein: NUMBER,
          carbs: NUMBER,
          fat: NUMBER,
          fiber: OPTIONAL_NUMBER,
          sugar: OPTIONAL_NUMBER,
          salt: OPTIONAL_NUMBER,
          sodium: OPTIONAL_NUMBER,
          water: OPTIONAL_NUMBER,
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
          'description',
          'estimatedGrams',
          'confidence',
          'kcal',
          'protein',
          'carbs',
          'fat',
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

const PROMPT = `You are a food-composition analyst. Look at this photograph of food and report what is actually visible.

Rules:
- Identify the food exactly. Name the specific dish or variety a person would order or shop for ("Margherita pizza", "grilled salmon fillet", "chicken biryani"), never a broad category ("pizza", "fish", "rice dish") when the photo shows more. If the packaging or the plate makes the exact product clear, use that name. Use the common English name that matches how the food appears in USDA FoodData Central composition data, so the figures below describe the same food you named.
- List each distinct food on the plate as its own entry in "foods", most prominent first. Do not add foods that are not visible.
- Estimate the portion weight in grams for each food from the visual cues (plate size, cutlery, the food itself). Use a realistic serving if the scale is impossible to judge.
- Give the nutrients for THAT portion, not per 100 g:
  kcal (kcal), protein/carbs/fat/fiber/sugar (g), salt (g), sodium (mg), water (g).
  Look up that exact food in standard food-composition data (USDA FoodData Central) and scale those published values to the portion; do not estimate the energy from the ingredients you guessed, and do not report a per-100 g figure as if it were the portion. If a value is genuinely unknown, omit it rather than guessing zero.
- "ingredients": the components that make up the dish as visible or as its standard preparation, each with the grams it contributes to the portion. Keep the grams summing roughly to estimatedGrams.
- "vitamins" and "minerals": the notable micronutrients for the portion, with unit (mg, µg, IU) and percentDailyValue against the US FDA Daily Value for a 2,000 kcal diet. Include at least the vitamins and minerals the food is a meaningful source of.
- "confidence": how sure you are of the identification, per food.
- "notes": one or two sentences on anything that limits accuracy (hidden ingredients, sauces, uncertain scale). Leave it empty if nothing applies.
- Never invent values.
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
  return rows
    .filter((row) => row && typeof row.name === 'string' && row.name.trim())
    .slice(0, nutrients ? 24 : 30)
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
}

/** Keep only the fields the interface renders, with sane numbers. */
function normalise(raw) {
  const foods = Array.isArray(raw?.foods) ? raw.foods : []
  return {
    foods: foods
      .filter((food) => food && typeof food.name === 'string' && food.name.trim())
      .slice(0, 8)
      .map((food) => ({
        name: food.name.trim().slice(0, 120),
        description: typeof food.description === 'string' ? food.description.trim().slice(0, 300) : '',
        estimatedGrams: cleanNumber(food.estimatedGrams, 0, 20000) || 0,
        confidence: ['high', 'medium', 'low'].includes(food.confidence) ? food.confidence : 'medium',
        kcal: cleanNumber(food.kcal, 0, 20000) || 0,
        protein: cleanNumber(food.protein, 1, 2000) || 0,
        carbs: cleanNumber(food.carbs, 1, 2000) || 0,
        fat: cleanNumber(food.fat, 1, 2000) || 0,
        fiber: cleanNumber(food.fiber, 1, 500),
        sugar: cleanNumber(food.sugar, 1, 1000),
        salt: cleanNumber(food.salt, 2, 500),
        sodium: cleanNumber(food.sodium, 0, 100000),
        water: cleanNumber(food.water, 1, 20000),
        ingredients: cleanList(food.ingredients),
        vitamins: cleanList(food.vitamins, { nutrients: true }),
        minerals: cleanList(food.minerals, { nutrients: true }),
      })),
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

  const response = await fetch(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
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
    }),
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    let message = `The food analysis service returned ${response.status}.`
    try {
      const parsed = JSON.parse(detail)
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

  const payload = await response.json()
  const candidate = payload?.candidates?.[0]
  const text = candidate?.content?.parts?.map((part) => part.text || '').join('') || ''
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
