/**
 * Client for the photo analysis endpoint.
 *
 * The Gemini key never reaches the browser: this posts the captured frame to
 * /api/analyze-food, which runs on the server with the key in its environment.
 */

const ENDPOINT = '/api/analyze-food'

export class FoodAnalysisError extends Error {
  constructor(message, { status = 0, code = 'unknown' } = {}) {
    super(message)
    this.name = 'FoodAnalysisError'
    this.status = status
    this.code = code
  }
}

const MESSAGES = {
  no_api_key:
    'Photo analysis is not configured on the server. Add GEMINI_API_KEY to the environment and restart.',
  bad_image: 'That photo could not be read. Try another image.',
  bad_api_key:
    'The photo analysis is not working: the Gemini API key on the server was rejected. Replace GEMINI_API_KEY with a valid key and redeploy.',
  rate_limited: 'The photo analysis is busy right now. Wait a few seconds and try again.',
  blocked: 'The photo analysis service refused to analyse this image.',
  empty: 'The photo analysis returned nothing for this image.',
  unreadable: 'The photo analysis returned a result that could not be read.',
}

let pending = null

/**
 * The analysis the scanner started for the current photo, or null.
 *
 * Detection is started at the same time as this analysis, so it reads the
 * pending call and lets the server's verdict on the whole photo decide whether
 * an on-device guess is food or not.
 */
export function pendingPhotoAnalysis() {
  return pending
}

/**
 * Ask the server to describe the food in a captured frame.
 * @param {string} imageDataUrl base64 JPEG/PNG/WebP data URL
 * @returns {Promise<{foods: Array, notes: string, model: string, analysedAt: string}>}
 */
export function analyzeFoodPhoto(imageDataUrl, { signal } = {}) {
  const request = runAnalysis(imageDataUrl, { signal })
  pending = request
  return request
}

async function runAnalysis(imageDataUrl, { signal } = {}) {
  if (!imageDataUrl) throw new FoodAnalysisError('There is no photo to analyse.')

  let response
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: imageDataUrl }),
      signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new FoodAnalysisError(
      'The photo could not be sent for analysis. Check your connection and try again.',
      { code: 'network' },
    )
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const code = payload?.code || 'unknown'
    const message =
      MESSAGES[code] ||
      (response.status === 404
        ? 'The photo analysis endpoint is not available on this deployment.'
        : payload?.error || `The photo analysis failed (${response.status}).`)
    throw new FoodAnalysisError(message, { status: response.status, code })
  }
  if (!payload || !Array.isArray(payload.foods)) {
    throw new FoodAnalysisError(MESSAGES.unreadable, { code: 'unreadable' })
  }
  return payload
}
