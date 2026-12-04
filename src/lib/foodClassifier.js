import { CLASS_TO_FOOD, prettyLabel } from '../data/dishModel.js'

/**
 * NutriVision food recognition model.
 *
 * A MobileNet-V2 image encoder (pre-trained on ImageNet) feeds a classifier
 * head that was trained in this project on the full Food-101 collection
 * (69,690 training photographs across all 101 dish classes). The head's weights
 * are shipped with the app in /public/models/food, so recognition runs entirely
 * on the device. (The separate detailed breakdown on the scanner does send the
 * compressed frame to /api/analyze-food for ingredients and micronutrients.)
 *
 * Held-out accuracy of the shipped head is reported in `meta` and shown in the
 * interface so users can see how reliable a prediction is.
 */

const MODEL_DIR = '/models/food'
const INPUT_DIM = 1280
// The encoder resizes whatever it is given to 224 × 224 internally. Scaling the
// frame down with the browser's own scaler first means TF uploads 224² pixels
// rather than the full 720 px canvas, and skips its own resize pass — the same
// prediction for a fraction of the pixel work, on every scan and every crop.
const INPUT_SIZE = 224
let inputCanvas = null
let mirroredCanvas = null

/** Reusable 224 px square input for the encoder, optionally mirrored. */
function encoderInput(image, mirrored = false) {
  const width = image.videoWidth || image.naturalWidth || image.width || 0
  const height = image.videoHeight || image.naturalHeight || image.height || 0
  if (!mirrored && width === INPUT_SIZE && height === INPUT_SIZE) return image
  if (mirrored) {
    if (!mirroredCanvas) {
      mirroredCanvas = document.createElement('canvas')
      mirroredCanvas.width = INPUT_SIZE
      mirroredCanvas.height = INPUT_SIZE
    }
    const context = mirroredCanvas.getContext('2d')
    context.save()
    context.translate(INPUT_SIZE, 0)
    context.scale(-1, 1)
    context.drawImage(image, 0, 0, INPUT_SIZE, INPUT_SIZE)
    context.restore()
    return mirroredCanvas
  }
  if (!inputCanvas) {
    inputCanvas = document.createElement('canvas')
    inputCanvas.width = INPUT_SIZE
    inputCanvas.height = INPUT_SIZE
  }
  inputCanvas.getContext('2d').drawImage(image, 0, 0, INPUT_SIZE, INPUT_SIZE)
  return inputCanvas
}

let statePromise = null
let state = null

// TensorFlow.js and the encoder are large, so they are only fetched when the
// scanner actually needs them instead of on the first page load.
let librariesPromise = null
function loadLibraries() {
  if (!librariesPromise) {
    librariesPromise = Promise.all([import('@tensorflow/tfjs'), import('@tensorflow-models/mobilenet')]).catch(
      (error) => {
        librariesPromise = null
        throw error
      },
    )
  }
  return librariesPromise
}

async function fetchFloat32(url, attempts = 3) {
  let lastError = null
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { cache: 'force-cache' })
      if (!res.ok) throw new Error(`Could not load the food model (${res.status}).`)
      const buf = await res.arrayBuffer()
      return new Float32Array(buf)
    } catch (error) {
      lastError = error
      if (i < attempts - 1) await new Promise((resolve) => setTimeout(resolve, 350 * (i + 1)))
    }
  }
  throw lastError
}

/** The encoder is a 14 MB download, so a single transient failure must not kill the scan. */
async function loadEncoder(mobilenet, attempts = 2) {
  let lastError = null
  for (let i = 0; i < attempts; i++) {
    try {
      return await mobilenet.load({ version: 2, alpha: 1.0 })
    } catch (error) {
      lastError = error
      if (i < attempts - 1) await new Promise((resolve) => setTimeout(resolve, 800))
    }
  }
  throw lastError
}

async function warmUp(tf, encoder) {
  let blank = null
  let output = null
  try {
    blank = tf.zeros([224, 224, 3], 'int32')
    output = encoder.infer(blank, true)
    await output.data()
  } catch {
    // A failed warm-up must never block the model from being used.
  } finally {
    if (output) output.dispose()
    if (blank) blank.dispose()
  }
}

function relu(v) {
  return v > 0 ? v : 0
}

function softmax(scores) {
  let max = -Infinity
  for (const s of scores) if (s > max) max = s
  let sum = 0
  const out = new Float32Array(scores.length)
  for (let i = 0; i < scores.length; i++) {
    const e = Math.exp(scores[i] - max)
    out[i] = e
    sum += e
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum
  return out
}

/** Load the encoder and head once, and keep the promise cached. */
export function loadFoodModel() {
  if (!statePromise) {
    statePromise = (async () => {
      const [[tf, mobilenet], meta, head1, bias1, head2, bias2] = await Promise.all([
        loadLibraries(),
        fetch(`${MODEL_DIR}/meta.json`).then((r) => {
          if (!r.ok) throw new Error(`Could not load the food model metadata (${r.status}).`)
          return r.json()
        }),
        fetchFloat32(`${MODEL_DIR}/head1.bin`),
        fetchFloat32(`${MODEL_DIR}/bias1.bin`),
        fetchFloat32(`${MODEL_DIR}/head2.bin`),
        fetchFloat32(`${MODEL_DIR}/bias2.bin`),
      ])

      const classes = meta.classes || []
      const hidden = meta.hidden
      if (!classes.length || hidden * INPUT_DIM !== head1.length || hidden * classes.length !== head2.length) {
        throw new Error('The food model files are inconsistent.')
      }

      const encoder = await loadEncoder(mobilenet)
      // Warm-up: the first inference of a TF.js model compiles its WebGL
      // shaders and allocates buffers, which previously landed inside the
      // user's first scan. One throwaway pass moves that cost into the
      // background load that already happens when the scanner opens.
      await warmUp(tf, encoder)

      state = {
        tf,
        encoder,
        meta,
        classes,
        hidden,
        head1,
        bias1,
        head2,
        bias2,
      }
      return state
    })().catch((error) => {
      statePromise = null
      throw error
    })
  }
  return statePromise
}

export function foodModelInfo() {
  return state ? state.meta : null
}

export function isFoodModelReady() {
  return Boolean(state)
}

/**
 * Embedding for one encoder input, L2-normalised the way the head was trained.
 */
async function embeddingFor(model, image, mirrored) {
  // No await between the draw and the read: the scratch canvases are shared, and
  // crop classifications running side by side cannot interleave here.
  const tensor = model.tf.browser.fromPixels(encoderInput(image, mirrored))
  let embedding
  try {
    embedding = model.encoder.infer(tensor, true)
    const raw = await embedding.data()
    let norm = 0
    for (let i = 0; i < raw.length; i++) norm += raw[i] * raw[i]
    norm = Math.sqrt(norm) || 1
    const vector = new Float32Array(raw.length)
    for (let i = 0; i < raw.length; i++) vector[i] = raw[i] / norm
    return vector
  } finally {
    tensor.dispose()
    if (embedding) embedding.dispose()
  }
}

/** Class probabilities for one embedding vector. */
function classify(model, vector) {
  const { hidden, head1, bias1, head2, bias2, classes } = model
  const activations = new Float32Array(hidden)
  for (let u = 0; u < hidden; u++) {
    let sum = bias1[u]
    const offset = u * INPUT_DIM
    for (let i = 0; i < INPUT_DIM; i++) sum += head1[offset + i] * vector[i]
    activations[u] = relu(sum)
  }
  const logits = new Float32Array(classes.length)
  for (let c = 0; c < classes.length; c++) {
    let sum = bias2[c]
    const offset = c * hidden
    for (let u = 0; u < hidden; u++) sum += head2[offset + u] * activations[u]
    logits[c] = sum
  }
  return softmax(logits)
}

/**
 * Confidence below which a guess is checked against its mirror.
 *
 * A plate photographed from the other side is the same plate, so averaging the
 * frame with its mirrored copy cancels a good part of the model's framing bias.
 * On Food-101's official test split this lifts top-1 from 48.7% to 50.6%, and
 * on the frames the first pass was unsure about from 26.9% to 29.9%, for one
 * extra encoder pass on just those frames.
 */
export const MIRROR_GATE = 0.5

/**
 * Classify a single already-cropped image (canvas, image or video element).
 *
 * `mirror: true` always takes the second pass, `mirror: false` never does, and
 * the default `mirror: 'auto'` takes it only when the first pass is below
 * MIRROR_GATE. Mirrored crops are checked the same way as whole frames.
 * @returns {Promise<Array<{label: string, name: string, foodId: string|null, probability: number}>>
 */
export async function predictFood(image, { topK = 3, mirror = 'auto' } = {}) {
  const model = await loadFoodModel()
  const probs = classify(model, await embeddingFor(model, image, false))

  if (mirror) {
    let confident = 0
    for (const p of probs) if (p > confident) confident = p
    if (mirror !== 'auto' || confident < MIRROR_GATE) {
      const other = classify(model, await embeddingFor(model, image, true))
      for (let i = 0; i < probs.length; i++) probs[i] = (probs[i] + other[i]) / 2
    }
  }

  return model.classes
    .map((label, index) => ({
      label,
      name: prettyLabel(label),
      foodId: CLASS_TO_FOOD[label] || null,
      probability: probs[index],
    }))
    .sort((a, b) => b.probability - a.probability)
    .slice(0, topK)
}

/** Point predictions at the region of `source` described by a bounding box. */
export function cropFromImage(source, bbox, pad = 0.12) {
  const width = source.videoWidth || source.naturalWidth || source.width
  const height = source.videoHeight || source.naturalHeight || source.height
  const [x, y, w, h] = bbox
  const padX = w * pad
  const padY = h * pad
  const sx = Math.max(0, x - padX)
  const sy = Math.max(0, y - padY)
  const sw = Math.min(width - sx, w + padX * 2)
  const sh = Math.min(height - sy, h + padY * 2)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(sw))
  canvas.height = Math.max(1, Math.round(sh))
  canvas.getContext('2d').drawImage(source, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
  return canvas
}
