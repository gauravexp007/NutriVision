/**
 * Client for the photo analysis endpoint.
 *
 * The Gemini key never reaches the browser: this posts the captured frame to
 * /api/analyze-food, which runs on the server with the key in its environment.
 *
 * Speed: the frame is shrunk to 512 px and re-encoded before it is sent. The
 * upload drops to about a fifth of its size and the vision model reads fewer
 * pixels, while the dish, its garnish and the edge of the plate stay visible.
 * A photo already read is answered from a small cache, so "Detect again" on the
 * same frame does not pay for the upload and the model pass twice.
 */

const ENDPOINT = '/api/analyze-food'

/** Longest edge of the copy sent for the detailed reading. */
export const UPLOAD_SIDE = 512
const UPLOAD_QUALITY = 0.62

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

// The last few readings, keyed by the image that was sent.
const READINGS = new Map()
const MAX_READINGS = 4

const cacheKey = (dataUrl) => {
  const text = String(dataUrl || '')
  return `${text.length}:${text.slice(-64)}`
}

/**
 * A smaller JPEG of the same frame, as a data URL.
 *
 * A canvas that cannot be created, an image that will not decode or a browser
 * without the API all fall back to the original frame: a slower scan is much
 * better than no scan.
 */
export function shrinkForUpload(imageDataUrl) {
  return new Promise((resolve) => {
    if (typeof document === 'undefined' || !imageDataUrl) {
      resolve(imageDataUrl)
      return
    }
    const image = new Image()
    image.onload = () => {
      try {
        const width = image.naturalWidth || image.width
        const height = image.naturalHeight || image.height
        const scale = Math.min(1, UPLOAD_SIDE / Math.max(width, height))
        if (scale === 1 && imageDataUrl.length < 90_000) {
          resolve(imageDataUrl)
          return
        }
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(width * scale))
        canvas.height = Math.max(1, Math.round(height * scale))
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
        const smaller = canvas.toDataURL('image/jpeg', UPLOAD_QUALITY)
        resolve(smaller && smaller.length < imageDataUrl.length ? smaller : imageDataUrl)
      } catch {
        resolve(imageDataUrl)
      }
    }
    image.onerror = () => resolve(imageDataUrl)
    image.src = imageDataUrl
  })
}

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

  const key = cacheKey(imageDataUrl)
  const cached = READINGS.get(key)
  if (cached) return cached

  const startedAt = Date.now()
  const upload = await shrinkForUpload(imageDataUrl)
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')

  let response
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: upload }),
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

  const reading = { ...payload, elapsedMs: Date.now() - startedAt }
  READINGS.set(key, reading)
  if (READINGS.size > MAX_READINGS) READINGS.delete(READINGS.keys().next().value)
  return reading
}
