import { FOOD_BY_ID } from '../data/foods.js'
import { clamp, round } from './utils.js'

/**
 * Detection module.
 *
 * Runs a real, pre-trained object detector (TensorFlow.js COCO-SSD, a
 * Single Shot Detector on MobileNet) fully in the browser. It returns actual
 * model output for the pixels it is given — no random or mock results.
 *
 * The COCO taxonomy only contains a limited set of foods, so anything the model
 * recognises outside our nutrition catalogue is surfaced as "not in the
 * nutrition database" and the user can add the correct food manually.
 */

let modelPromise = null
let modelReady = false

// TensorFlow.js is loaded on demand so it never blocks the first paint of the app.
let librariesPromise = null
function loadLibraries() {
  if (!librariesPromise) {
    librariesPromise = Promise.all([import('@tensorflow/tfjs'), import('@tensorflow-models/coco-ssd')]).catch(
      (error) => {
        librariesPromise = null
        throw error
      },
    )
  }
  return librariesPromise
}

export function isModelReady() {
  return modelReady
}

export function loadDetector() {
  if (!modelPromise) {
    modelPromise = loadLibraries()
      .then(([, cocoSsd]) => cocoSsd.load({ base: 'lite_mobilenet_v2' }))
      .then((model) => {
        modelReady = true
        return model
      })
      .catch((error) => {
        modelPromise = null
        throw error
      })
  }
  return modelPromise
}

/** COCO class name -> id in our local nutrition dataset. */
export const COCO_TO_FOOD = {
  banana: 'banana',
  apple: 'apple',
  orange: 'orange',
  broccoli: 'broccoli',
  carrot: 'carrot',
  sandwich: 'sandwich',
  pizza: 'pizza',
  donut: 'donut',
  cake: 'cake',
  'hot dog': 'hot dog',
  'potted plant': null,
  bowl: null,
  cup: null,
  fork: null,
  knife: null,
  spoon: null,
  'wine glass': null,
  bottle: null,
  'dining table': null,
}

/** Non-food classes we simply ignore. */
const IGNORED = new Set([
  'person',
  'chair',
  'couch',
  'bed',
  'tv',
  'laptop',
  'cell phone',
  'remote',
  'book',
  'scissors',
  'teddy bear',
  'handbag',
  'vase',
  'clock',
  'keyboard',
  'mouse',
])

const MIN_SCORE = 0.4

/**
 * Run detection on an image/canvas/video element.
 * @returns {Promise<{detections: Array, width: number, height: number}>}
 */
export async function detectFood(image, { threshold = MIN_SCORE } = {}) {
  const model = await loadDetector()
  const width = image.videoWidth || image.naturalWidth || image.width
  const height = image.videoHeight || image.naturalHeight || image.height
  const predictions = await model.detect(image, 20, threshold)

  const detections = predictions
    .filter((p) => !IGNORED.has(p.class))
    .map((p) => {
      const foodId = COCO_TO_FOOD[p.class] ?? null
      const food = foodId ? FOOD_BY_ID[foodId] : null
      return {
        id: `${p.class}-${Math.round(p.bbox[0])}-${Math.round(p.bbox[1])}`,
        label: p.class,
        confidence: round(p.score * 100, 0),
        bbox: p.bbox.map((n) => Math.round(n)),
        foodId,
        supported: Boolean(food),
      }
    })
    .sort((a, b) => b.confidence - a.confidence)

  return { detections, width, height }
}

/**
 * Portion estimation from a single 2D bounding box.
 *
 * Webcam images have no depth or scale reference, so this is deliberately a
 * coarse heuristic: the box area relative to the frame is compared with the
 * area a typical portion of that food occupies, and the result is expressed as
 * a weight range rather than a precise number. Users can always adjust it.
 */
export function estimatePortion({ bbox, imageWidth, imageHeight, food }) {
  if (!food || !bbox) return { grams: 0, low: 0, high: 0, method: 'none' }
  const [x, y, w, h] = bbox
  const frameArea = Math.max(1, imageWidth * imageHeight)
  const areaFraction = clamp((w * h) / frameArea, 0.01, 0.95)
  const referenceFraction = 0.1
  const factor = clamp(Math.sqrt(areaFraction / referenceFraction), 0.45, 2.4)
  const grams = Math.max(5, Math.round((food.serving * factor) / 5) * 5)
  return {
    grams,
    low: Math.round(grams * 0.7),
    high: Math.round(grams * 1.35),
    method: 'bbox-area',
  }
}
