import { FOOD_BY_ID } from '../data/foods.js'
import { CLASS_TO_FOOD } from '../data/dishModel.js'
import { clamp, round } from './utils.js'
import { cropFromImage, loadFoodModel, predictFood } from './foodClassifier.js'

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

/** Load the object detector (used for localisation and fresh produce). */
export function loadDetector() {
  if (!modelPromise) {
    modelPromise = loadLibraries()
      .then(([, cocoSsd]) => cocoSsd.load({ base: 'lite_mobilenet_v2' }))
      .then((model) => model)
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
const WHOLE_MIN = 0.12
const EXTRA_MIN = 0.2
const EXTRA_RELATIVE = 0.6

const PRODUCE_CLASSES = ['banana', 'apple', 'orange', 'broccoli', 'carrot']
const PRODUCE_FOOD_IDS = PRODUCE_CLASSES.map((c) => COCO_TO_FOOD[c])

/** Every dish class the trained model can name, as display names. */
export const RECOGNISABLE_DISHES = [...new Set(Object.values(CLASS_TO_FOOD))]
  .map((id) => FOOD_BY_ID[id]?.name)
  .filter(Boolean)
  .sort((a, b) => a.localeCompare(b))

/**
 * Run recognition on an image/canvas/video element.
 * @returns {Promise<{detections: Array, width: number, height: number, recognition: object|null}>}
 */
export async function detectFood(image, { threshold = MIN_SCORE } = {}) {
  const width = image.videoWidth || image.naturalWidth || image.width
  const height = image.videoHeight || image.naturalHeight || image.height

  const { detector, classifier } = await loadDetectionModels()

  let predictions = []
  if (classifier) {
    try {
      predictions = await predictFood(image, { topK: 6 })
    } catch (error) {
      predictions = []
    }
  }

  const detections = []
  const covered = new Set()

  // 1. Bounding boxes from COCO-SSD, refined by the dish classifier on the crop.
  if (detector) {
    let found = []
    try {
      found = await detector.detect(image, 20, threshold)
    } catch {
      found = []
    }
    for (const p of found) {
      if (IGNORED.has(p.class)) continue
      const bbox = p.bbox.map((n) => Math.round(n))
      let foodId = COCO_TO_FOOD[p.class] ?? null
      let label = foodId ? FOOD_BY_ID[foodId]?.name || p.class : p.class
      let confidence = round(p.score * 100, 0)
      let refinedBy = null

      if (foodId && classifier) {
        try {
          const cropTop = (await predictFood(cropFromImage(image, p.bbox), { topK: 1 }))[0]
          const cropFood = cropTop?.foodId ? FOOD_BY_ID[cropTop.foodId] : null
          if (cropFood && cropTop.probability >= 0.45) {
            foodId = cropFood.id
            label = cropFood.name
            confidence = round(cropTop.probability * 100, 0)
            refinedBy = 'classifier'
          }
        } catch {
          // keep the COCO label when the crop cannot be classified
        }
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
  if (top && top.foodId && top.probability >= WHOLE_MIN) {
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

  detections.sort((a, b) => b.confidence - a.confidence)

  return {
    detections,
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
