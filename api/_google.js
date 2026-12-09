/**
 * One place for calling Gemini's generateContent API.
 *
 * Both the photo reading and the web research go through here so they share the
 * same request shape, the same timeout, and the same answer to the one setting
 * that dominates latency: reasoning tokens. Neither stage benefits from a long
 * chain of thought — one is reading a photo, the other reporting a published
 * record — so the thinking budget is switched off, and the request is retried
 * unchanged for models that reject that option.
 */

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'

/** One abort signal that fires on the caller's abort or the timeout. */
export function timeoutSignal(signal, ms = 25_000) {
  const timeout = AbortSignal.timeout(ms)
  if (!signal) return timeout
  if (typeof AbortSignal.any === 'function') return AbortSignal.any([signal, timeout])
  return timeout
}

function parseJson(text) {
  try {
    return text ? JSON.parse(text) : null
  } catch {
    return null
  }
}

/**
 * POST a generateContent request.
 * @returns {Promise<{response: Response, text: string, payload: any}>} the raw
 *   response plus its already-read text and parsed JSON, so a caller never has
 *   to read the body twice.
 */
export async function generateContent({
  apiKey,
  model,
  body,
  signal,
  timeoutMs = 25_000,
  thinking = true,
}) {
  const url = `${ENDPOINT}/${encodeURIComponent(model)}:generateContent?key=${apiKey}`
  const base = body?.generationConfig || {}

  const post = async (generationConfig) => {
    const send = async () => {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: timeoutSignal(signal, timeoutMs),
        body: JSON.stringify({ ...body, generationConfig }),
      })
      const text = await response.text().catch(() => '')
      return { response, text, payload: parseJson(text) }
    }
    const first = await send()
    // 500 and 503 mean the service is briefly busy, not that the request is
    // wrong. One immediate retry usually lands on a working instance, which is
    // better than handing the scanner a failure it would have to redo.
    if (first.response.status !== 500 && first.response.status !== 503) return first
    if (signal?.aborted) return first
    await new Promise((resolve) => setTimeout(resolve, 400))
    return send()
  }

  if (!thinking) return post(base)

  // A low thinking level keeps the answer factual and quick; models that do not
  // know this field reject it with a 400 in a few milliseconds, so the cheaper
  // budget form and finally the untouched request are tried in turn.
  let result = await post({ ...base, thinkingConfig: { thinkingLevel: 'low' } })
  if (result.response.status === 400) {
    result = await post({ ...base, thinkingConfig: { thinkingBudget: 0 } })
  }
  if (result.response.status === 400) {
    result = await post(base)
  }
  return result
}

/** The text of the first candidate, or an empty string. */
export function candidateText(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts
  if (!Array.isArray(parts)) return ''
  return parts.map((part) => part.text || '').join('')
}
