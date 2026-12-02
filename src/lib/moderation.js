/**
 * On-device content check for photos taken with the scanner.
 *
 * A food photo should never be sexual content, so every captured frame is
 * screened before it is shown, analysed or kept. The classifier is a
 * MobileNetV2 model whose weights live in public/models/nsfw, so the photo is
 * never uploaded and the check works offline.
 *
 * What it can and cannot do: the model recognises five classes — Drawing,
 * Hentai, Neutral, Porn and Sexy. It does not detect gore, violence, drugs or
 * other categories, and no classifier is perfect. A frame is only treated as
 * sensitive when one of those classes clears the thresholds below, so the false
 * positives a colour or skin-tone heuristic would produce are avoided.
 */
import * as tf from '@tensorflow/tfjs'

const MODEL_URL = '/models/nsfw/model.json'
const IMAGE_SIZE = 224

// Output order of the model's five-unit softmax.
const CLASSES = ['Drawing', 'Hentai', 'Neutral', 'Porn', 'Sexy']

// Class thresholds. Porn/Hentai are explicit, so a moderate score is enough.
// Sexy covers suggestive nudity and sits higher because clothing, skin and
// food photography can nudge it.
export const SENSITIVE_THRESHOLDS = {
  Porn: 0.5,
  Hentai: 0.5,
  Sexy: 0.75,
}

let modelPromise = null
let inputCanvas = null

/**
 * The classifier reads a 224 px square. Drawing the frame down with the
 * browser's own scaler first means TF uploads 224² pixels and starts the model
 * straight away, instead of pushing the full 720 px frame through WebGL and then
 * resizing it on the GPU.
 */
function classifierInput(canvas) {
  if (!inputCanvas) {
    inputCanvas = document.createElement('canvas')
    inputCanvas.width = IMAGE_SIZE
    inputCanvas.height = IMAGE_SIZE
  }
  inputCanvas.getContext('2d').drawImage(canvas, 0, 0, IMAGE_SIZE, IMAGE_SIZE)
  return inputCanvas
}

/** Load and cache the classifier. The weights are static files in the app. */
export function loadModerationModel() {
  if (!modelPromise) {
    modelPromise = tf
      .loadLayersModel(MODEL_URL)
      .then(async (model) => {
        // Compile the shaders now so the first real photo is not slower.
        const warm = model.predict(tf.zeros([1, IMAGE_SIZE, IMAGE_SIZE, 3]))
        await warm.data()
        warm.dispose()
        return model
      })
      .catch((error) => {
        modelPromise = null
        throw error
      })
  }
  return modelPromise
}

export function isModerationReady() {
  return Boolean(modelPromise)
}

/**
 * Screen one already-prepared frame.
 * @param {HTMLCanvasElement} canvas the frame the scanner would analyse
 * @returns {Promise<{sensitive: boolean, category: string, score: number, scores: Record<string, number>}>}
 * @throws if the classifier itself cannot be loaded, so callers can tell the
 * difference between "clean" and "not checked".
 */
export async function screenPhoto(canvas) {
  const model = await loadModerationModel()
  const logits = tf.tidy(() => {
    // Same preprocessing the model was trained and packaged with. The draw and
    // the read happen without an await between them, so the shared scratch
    // canvas can never be overwritten by a second check mid-read.
    const pixels = tf.browser.fromPixels(classifierInput(canvas))
    const normalized = pixels.toFloat().div(255)
    return model.predict(normalized.reshape([1, IMAGE_SIZE, IMAGE_SIZE, 3]))
  })

  let values
  try {
    values = await logits.data()
  } finally {
    logits.dispose()
  }

  const scores = {}
  CLASSES.forEach((name, index) => {
    scores[name] = values[index] ?? 0
  })

  let category = 'Neutral'
  let score = 0
  for (const [label, threshold] of Object.entries(SENSITIVE_THRESHOLDS)) {
    if ((scores[label] ?? 0) >= threshold && (scores[label] ?? 0) > score) {
      category = label
      score = scores[label]
    }
  }
  return { sensitive: category !== 'Neutral', category, score, scores }
}

/** Plain-language name for a flagged class, used in the warning. */
export function categoryLabel(category) {
  if (category === 'Porn' || category === 'Hentai') return 'explicit sexual content'
  if (category === 'Sexy') return 'sexually suggestive content'
  return 'sensitive content'
}
