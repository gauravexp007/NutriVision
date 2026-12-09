import { researchWithReference } from './_researchRoute.js'

/**
 * POST /api/research-food  { foods: [{ name, grams }] }
 *
 * The second stage of a scan: the photo analysis names the foods, this looks
 * them up for their published record, ingredients and nutrients. A food in the
 * app's reference table is answered from that table at once; anything else goes
 * to the web. Runs on Vercel as a Node function and, in development, through the
 * Vite middleware in vite.config.js, so the Gemini key never reaches the browser.
 */
export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST with the identified foods in the body.' })
    return
  }

  const body = typeof req.body === 'string' ? safeJson(req.body) : req.body
  const foods = Array.isArray(body?.foods) ? body.foods : null
  if (!foods || !foods.length) {
    res.status(400).json({ error: 'Send the identified foods as [{ name, grams }] in "foods".', code: 'no_foods' })
    return
  }

  try {
    const research = await researchWithReference(foods, {
      apiKey: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_RESEARCH_MODEL || process.env.GEMINI_MODEL || undefined,
    })
    res.setHeader('Cache-Control', 'no-store')
    res.status(200).json(research)
  } catch (error) {
    const status = error?.status && error.status >= 400 && error.status < 600 ? error.status : 500
    res.status(status).json({
      error: error?.message || 'The web research failed.',
      code: error?.code || 'unknown',
    })
  }
}

function safeJson(value) {
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}
