import { FOOD_BY_ID } from '../data/foods.js'
import { CLASS_TO_FOOD } from '../data/dishModel.js'
import { clamp, round } from './utils.js'
import { cropFromImage, loadFoodModel, predictFood } from './foodClassifier.js'
import { pendingPhotoAnalysis } from './foodAnalysis.js'

/**
 * Detection module.
 *
 * Two real, on-device models run on the captured pixels:
 *
 * 1. NutriVision's food classifier — a MobileNet-V2 encoder plus a head trained
 *    in this project on the full Food-101 collection (69,690 photographs, all
 *    101 dish classes). It names the dish in the frame and is the primary
 *    source of results.
 * 2. COCO-SSD — a general object detector used to locate food items and to
 *    recognise fresh produce (banana, apple, orange, broccoli, carrot) that the
 *    dish classifier does not cover.
 *
 * Every number shown comes from those models plus the local nutrition table.
 * Nothing is randomised, and anything the models do not recognise is reported
 * as unrecognised instead of being guessed.
 *
 * Neither model can say "this is not food at all": the dish classifier always
 * names its closest class. The scanner therefore starts the server-side photo
 * analysis at the same time, and that whole-photo verdict decides whether a
 * local guess is a meal — a photo of a room must not come back as a dish.
 */

let modelPromise = null
let modelReady = false
let modelError = null
let availability = { classifier: false, detector: false }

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

export function detectorError() {
  return modelError
}

/**
 * Run one throwaway detection so the detector's GPU shaders are compiled during
 * the background model load rather than during the user's first scan.
 */
async function warmDetector(model) {
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    await model.detect(canvas, 1, 0.99)
  } catch {
    // Best effort only.
  }
}

/** Load the object detector (used for localisation and fresh produce). */
export function loadDetector() {
  if (!modelPromise) {
    modelPromise = loadLibraries()
      .then(([, cocoSsd]) => cocoSsd.load({ base: 'lite_mobilenet_v2' }))
      .then(async (model) => {
        await warmDetector(model)
        return model
      })
      .catch((error) => {
        modelPromise = null
        throw error
      })
  }
  return modelPromise
}

/**
 * Load everything the scanner needs. The dish classifier is required; the
 * object detector only adds bounding boxes, so its failure is not fatal.
 */
export async function loadDetectionModels() {
  const [classifier, detector] = await Promise.allSettled([loadFoodModel(), loadDetector()])
  availability = {
    classifier: classifier.status === 'fulfilled',
    detector: detector.status === 'fulfilled',
  }
  if (!availability.classifier && !availability.detector) {
    modelReady = false
    modelError = classifier.reason || detector.reason
    throw modelError
  }
  modelReady = true
  modelError = null
  return { classifier: classifier.value || null, detector: detector.value || null }
}

/** Which of the two models are usable right now. */
export function detectionAvailability() {
  return availability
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
}

/** Non-food and packaging classes that carry no nutrition information. */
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
  'potted plant',
  'bowl',
  'cup',
  'fork',
  'knife',
  'spoon',
  'wine glass',
  'bottle',
  'dining table',
])

const MIN_SCORE = 0.4
// Whole-frame classification thresholds. The head's held-out top-1 accuracy is
// in the high 80s, so a low floor still yields usable suggestions; anything
// below it is reported as "not recognised" rather than guessed.
export const RECOGNITION_FLOOR = 0.12
// When the photo analysis cannot answer there is no whole-photo check, so a
// local guess has to be strong to be shown. A detector box around a known food
// is decent evidence; a whole-frame dish guess only counts when the classifier
// is genuinely sure.
const LOCAL_ONLY_DETECTOR_FLOOR = 40
const LOCAL_ONLY_CLASSIFIER_FLOOR = 60
// Never hold the local result hostage to a slow analysis call: if the server has
// not answered in this long, the confident-local-only rules decide instead.
const ANALYSIS_WAIT_MS = 12000
const EXTRA_MIN = 0.2
const EXTRA_RELATIVE = 0.6
// Each crop is a separate encoder pass, so only the largest candidate boxes are
// re-checked. A plate rarely holds more than three foods worth naming.
const MAX_CROP_CHECKS = 3
// A whole-frame prediction this strong already names the dish, so the COCO-SSD
// pass is skipped and the scan finishes in one model pass instead of two.
const DETECTOR_SKIP_ABOVE = 0.6

const PRODUCE_CLASSES = ['banana', 'apple', 'orange', 'broccoli', 'carrot']
const PRODUCE_FOOD_IDS = PRODUCE_CLASSES.map((c) => COCO_TO_FOOD[c])

/** Every dish class the trained model can name, as display names. */
export const RECOGNISABLE_DISHES = [...new Set(Object.values(CLASS_TO_FOOD))]
  .map((id) => FOOD_BY_ID[id]?.name)
  .filter(Boolean)
  .sort((a, b) => a.localeCompare(b))

/**
 * The server-side analysis the scanner started for this same photo.
 * 'food' and 'empty' are its answer about whether the photo holds food;
 * 'unknown' means it did not answer (no key, no network, rate limited).
 */
async function photoVerdict() {
  const pending = pendingPhotoAnalysis()
  if (!pending) return 'unknown'
  let timer = null
  try {
    const analysis = await Promise.race([
      pending,
      new Promise((resolve) => {
        timer = setTimeout(() => resolve(null), ANALYSIS_WAIT_MS)
      }),
    ])
    return Array.isArray(analysis?.foods) && analysis.foods.length ? 'food' : 'empty'
  } catch {
    return 'unknown'
  } finally {
    if (timer) clearTimeout(timer)
  }
}

/**
 * Run recognition on an image/canvas/video element.
 * @returns {Promise<{detections: Array, width: number, height: number, recognition: object|null}>}
 */
export async function detectFood(image, { threshold = MIN_SCORE } = {}) {
  const width = image.videoWidth || image.naturalWidth || image.width
  const height = image.videoHeight || image.naturalHeight || image.height

  const { detector, classifier } = await loadDetectionModels()

  // The dish classifier is the primary source and the cheaper of the two, so it
  // runs first. The object detector is only needed when the dish is not already
  // named with confidence: it exists to add boxes and to catch fresh produce the
  // dish model has no class for, and on a plainly recognised dish its forward
  // pass would just add its own runtime to the scan.
  const predictions = classifier ? await predictFood(image, { topK: 6 }).catch(() => []) : []
  const named = predictions[0]
  const skipDetector = Boolean(named && named.foodId && named.probability >= DETECTOR_SKIP_ABOVE)
  const boxes =
    detector && !skipDetector ? await detector.detect(image, 20, threshold).catch(() => []) : []

  const detections = []
  const covered = new Set()

  // 1. Bounding boxes from COCO-SSD, refined by the dish classifier on the crop.
  const crops = boxes
    .filter((p) => !IGNORED.has(p.class) && COCO_TO_FOOD[p.class])
    .slice(0, MAX_CROP_CHECKS)
  // Every crop is classified in one batch instead of one after another.
  const cropResults = classifier
    ? await Promise.all(
        crops.map((p) => predictFood(cropFromImage(image, p.bbox), { topK: 1 }).catch(() => null)),
      )
    : []
  const refinedById = new Map()
  crops.forEach((p, i) => {
    const top = cropResults[i]?.[0]
    const food = top?.foodId ? FOOD_BY_ID[top.foodId] : null
    if (food && top.probability >= 0.45) refinedById.set(p, { food, probability: top.probability })
  })

  if (detector) {
    for (const p of boxes) {
      if (IGNORED.has(p.class)) continue
      const bbox = p.bbox.map((n) => Math.round(n))
      let foodId = COCO_TO_FOOD[p.class] ?? null
      let label = foodId ? FOOD_BY_ID[foodId]?.name || p.class : p.class
      let confidence = round(p.score * 100, 0)
      let refinedBy = null

      const refined = refinedById.get(p)
      if (refined) {
        foodId = refined.food.id
        label = refined.food.name
        confidence = round(refined.probability * 100, 0)
        refinedBy = 'classifier'
      }

      const food = foodId ? FOOD_BY_ID[foodId] : null
      if (food) covered.add(food.id)
      detections.push({
        id: `${p.class}-${bbox[0]}-${bbox[1]}`,
        label,
        confidence,
        bbox,
        foodId: food ? food.id : null,
        supported: Boolean(food),
        source: refinedBy ?? 'coco-ssd',
      })
    }
  }

  // 2. The trained dish classifier on the whole frame.
  const top = predictions[0]
  if (top && top.foodId && top.probability >= RECOGNITION_FLOOR) {
    const food = FOOD_BY_ID[top.foodId]
    if (food && !covered.has(food.id)) {
      covered.add(food.id)
      detections.push({
        id: `dish-${top.label}`,
        label: food.name,
        confidence: round(top.probability * 100, 0),
        bbox: null,
        foodId: food.id,
        supported: true,
        source: 'food-classifier',
      })
      for (const extra of predictions.slice(1, 3)) {
        if (extra.probability < EXTRA_MIN || extra.probability < top.probability * EXTRA_RELATIVE) continue
        const extraFood = extra.foodId ? FOOD_BY_ID[extra.foodId] : null
        if (!extraFood || covered.has(extraFood.id)) continue
        covered.add(extraFood.id)
        detections.push({
          id: `dish-${extra.label}`,
          label: extraFood.name,
          confidence: round(extra.probability * 100, 0),
          bbox: null,
          foodId: extraFood.id,
          supported: true,
          source: 'food-classifier',
        })
      }
    }
  }

  // Let the whole-photo verdict decide what survives. When it says the photo
  // holds no food, the local guesses are dropped and the scan is rejected by the
  // caller; when it could not answer, only confident local matches are kept.
  const verdict = await photoVerdict()
  if (verdict === 'empty') {
    return { detections: [], width, height, recognition: null }
  }
  const usable =
    verdict === 'food'
      ? detections
      : detections.filter((det) =>
          det.source === 'coco-ssd'
            ? det.confidence >= LOCAL_ONLY_DETECTOR_FLOOR
            : det.confidence >= LOCAL_ONLY_CLASSIFIER_FLOOR,
        )

  usable.sort((a, b) => b.confidence - a.confidence)

  return {
    detections: usable,
    width,
    height,
    recognition: top
      ? {
          label: top.label,
          name: top.name,
          probability: top.probability,
          suggestions: predictions.slice(0, 3),
        }
      : null,
  }
}

/**
 * Portion estimation.
 *
 * Webcam images have no depth or scale reference, so this is deliberately a
 * coarse heuristic. When the model localised the food, the box area relative to
 * the frame is compared with the area a typical portion occupies; for a dish
 * named from the whole frame there is no box, so the dish's typical serving is
 * used unchanged. Users can always adjust the weight.
 */
export function estimatePortion({ bbox, imageWidth, imageHeight, food }) {
  if (!food) return { grams: 0, low: 0, high: 0, method: 'none' }
  if (!bbox) {
    return {
      grams: food.serving,
      low: Math.round(food.serving * 0.7),
      high: Math.round(food.serving * 1.4),
      method: 'typical-serving',
    }
  }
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
