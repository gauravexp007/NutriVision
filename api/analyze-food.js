import { analyseFoodPhoto } from './_gemini.js'

/**
 * POST /api/analyze-food  { image: "data:image/jpeg;base64,…" }
 *
 * Runs on Vercel as a Node function and, in development, through the Vite
 * middleware in vite.config.js. The Gemini key lives in the server environment
 * (GEMINI_API_KEY), never in the browser bundle.
 */
export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST with an image in the body.' })
    return
  }

  // Accept both the Node (Vercel) and the dev middleware call shapes.
  const body = typeof req.body === 'string' ? safeJson(req.body) : req.body
  const image = body?.image
  if (typeof image !== 'string' || !image.startsWith('data:image/')) {
    res.status(400).json({ error: 'Send the captured photo as a base64 image data URL in "image".' })
    return
  }

  try {
    const analysis = await analyseFoodPhoto(image, {
      apiKey: process.env.GEMINI_API_KEY,
      // The photo read has its own setting: the model that reads a plate best
      // and fastest is not always the one the web research uses.
      model: process.env.GEMINI_VISION_MODEL || undefined,
    })
    res.setHeader('Cache-Control', 'no-store')
    res.status(200).json(analysis)
  } catch (error) {
    const status = error?.status && error.status >= 400 && error.status < 600 ? error.status : 500
    res.status(status).json({
      error: error?.message || 'The food analysis failed.',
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
