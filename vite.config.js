import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { analyseFoodPhoto } from './api/_gemini.js'
import { researchWithReference } from './api/_researchRoute.js'

/**
 * Serve /api/analyze-food during `vite dev`.
 *
 * In production the request is handled by the Vercel function in api/, which
 * keeps the Gemini key on the server. The dev server needs the same route, so
 * the shared module is called from a middleware here instead of the key ever
 * being exposed through import.meta.env.
 */
function foodAnalysisApi(mode) {
  const env = loadEnv(mode, process.cwd(), '')
  const apiKey = process.env.GEMINI_API_KEY || env.GEMINI_API_KEY
  const model = process.env.GEMINI_VISION_MODEL || env.GEMINI_VISION_MODEL || undefined
  // The web research stage keeps its own model, and falls back to the general
  // GEMINI_MODEL rather than to the (faster, smaller) vision model.
  const researchModel =
    process.env.GEMINI_RESEARCH_MODEL ||
    env.GEMINI_RESEARCH_MODEL ||
    process.env.GEMINI_MODEL ||
    env.GEMINI_MODEL ||
    undefined

  return {
    name: 'nutrivision-food-analysis-api',
    configureServer(server) {
      // The second stage: look the identified foods up.
      server.middlewares.use('/api/research-food', async (req, res) => {
        const send = (status, payload) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(payload))
        }
        if (req.method === 'OPTIONS') {
          res.statusCode = 204
          res.end()
          return
        }
        if (req.method !== 'POST') {
          send(405, { error: 'Use POST with the identified foods in the body.' })
          return
        }
        let raw = ''
        try {
          for await (const chunk of req) {
            raw += chunk
            if (raw.length > 200_000) throw new Error('Too many foods to research.')
          }
          const foods = JSON.parse(raw || '{}')?.foods
          if (!Array.isArray(foods) || !foods.length) {
            send(400, { error: 'Send the identified foods as [{ name, grams }] in "foods".', code: 'no_foods' })
            return
          }
          const research = await researchWithReference(foods, { apiKey, model: researchModel })
          send(200, research)
        } catch (error) {
          const status = error?.status >= 400 && error.status < 600 ? error.status : 500
          send(status, { error: error?.message || 'The web research failed.', code: error?.code || 'unknown' })
        }
      })

      // The first stage: read the plate from the photo.
      server.middlewares.use('/api/analyze-food', async (req, res) => {
        const send = (status, payload) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(payload))
        }
        if (req.method === 'OPTIONS') {
          res.statusCode = 204
          res.end()
          return
        }
        if (req.method !== 'POST') {
          send(405, { error: 'Use POST with an image in the body.' })
          return
        }
        let raw = ''
        try {
          for await (const chunk of req) {
            raw += chunk
            if (raw.length > 12_000_000) throw new Error('The photo is too large.')
          }
          const image = JSON.parse(raw || '{}')?.image
          if (typeof image !== 'string' || !image.startsWith('data:image/')) {
            send(400, { error: 'Send the captured photo as a base64 image data URL in "image".' })
            return
          }
          const analysis = await analyseFoodPhoto(image, { apiKey, model })
          send(200, analysis)
        } catch (error) {
          const status = error?.status >= 400 && error.status < 600 ? error.status : 500
          send(status, { error: error?.message || 'The food analysis failed.', code: error?.code || 'unknown' })
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), foodAnalysisApi(mode)],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: false,
    allowedHosts: process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS
      ? process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS.split(',')
      : undefined,
  },
  build: {
    chunkSizeWarningLimit: 2000,
  },
}))
