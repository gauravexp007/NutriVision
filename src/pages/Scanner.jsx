import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Camera,
  CameraOff,
  CircleDot,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  ScanLine,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import DetectionOverlay from '../components/DetectionOverlay.jsx'
import FoodAnalysisPanel from '../components/FoodAnalysisPanel.jsx'
import ProcessingSteps from '../components/ProcessingSteps.jsx'
import FoodSearchDialog from '../components/FoodSearchDialog.jsx'
import FoodSamples from '../components/FoodSamples.jsx'
import {
  Badge,
  Button,
  Card,
  InfoHint,
  LuxeFrame,
  LuxeHeading,
  SectionHeading,
  Skeleton,
} from '../components/ui.jsx'
import { FOOD_BY_ID } from '../data/foods.js'
import {
  RECOGNISABLE_DISHES,
  RECOGNITION_FLOOR,
  detectFood,
  detectionAvailability,
  estimatePortion,
  loadDetectionModels,
} from '../lib/detection.js'
import { itemsFromAnalysis } from '../lib/analysisItems.js'
import { analyzeFoodPhoto } from '../lib/foodAnalysis.js'
import { mergeResearch, researchFoods } from '../lib/foodResearch.js'
import { foodModelInfo } from '../lib/foodClassifier.js'
import { ingredientsForItems, withIngredients } from '../lib/ingredients.js'
import { categoryLabel, screenPhoto } from '../lib/moderation.js'
import { guardStatus, registerSensitivePhoto, remainingLabel } from '../lib/scanGuard.js'
import {
  MAX_FILE_MB,
  compressImage,
  fileToImage,
  frameCanvas,
  validateImageFile,
} from '../lib/image.js'
import { round, uid } from '../lib/utils.js'
import { useApp } from '../store/AppContext.jsx'
import { useAuth } from '../store/AuthContext.jsx'

const PRODUCE = ['Banana', 'Apple', 'Orange', 'Broccoli', 'Carrot']
const OZ_GRAMS = 28.3495
const GRAM_PRESETS = [100, 200, 300, 450]
const OZ_PRESETS = [4, 7, 10, 16]

/**
 * Portion every recognised dish from the weight the user typed for the plate.
 * The weight is shared out in proportion to each dish's own heuristic estimate,
 * so a plate holding rice and curry does not give both the full weight. With no
 * weight typed the heuristic estimates are kept unchanged.
 */
function portionsForDetections({ detections, captured, plateGrams }) {
  const map = new Map()
  for (const det of detections) {
    const food = det.foodId ? FOOD_BY_ID[det.foodId] : null
    if (!food) continue
    const estimate = estimatePortion({
      bbox: det.bbox,
      imageWidth: captured?.width || 1,
      imageHeight: captured?.height || 1,
      food,
    })
    map.set(det.id, { food, estimate, grams: estimate.grams })
  }
  const entries = [...map.values()]
  if (plateGrams && entries.length) {
    const heuristicTotal = entries.reduce((sum, entry) => sum + entry.grams, 0) || entries.length
    for (const entry of entries) {
      const share = entries.length === 1 ? 1 : entry.grams / heuristicTotal
      const grams = Math.max(5, Math.round((plateGrams * share) / 5) * 5)
      entry.grams = grams
      entry.estimate = {
        grams,
        low: Math.round(grams * 0.9),
        high: Math.round(grams * 1.15),
        method: 'user-weight',
      }
    }
  }
  return map
}

function cameraErrorMessage(err) {
  const name = err?.name || ''
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return 'Camera permission was blocked. Allow camera access for this site in your browser (lock icon in the address bar), then try again. If NutriVision is embedded in a frame, open it in its own tab.'
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
    return 'No camera was found on this device. You can upload a photo instead.'
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'The camera is already in use by another app. Close the other app and try again.'
  }
  return `The camera could not be started${err?.message ? `: ${err.message}` : '.'} You can always upload a photo instead.`
}

export default function Scanner() {
  const navigate = useNavigate()
  const { setPendingScan, profile } = useApp()
  const { user } = useAuth()
  const uid = user?.uid || null

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const frameRef = useRef(null)
  const fileInputRef = useRef(null)

  const [mode, setMode] = useState('camera')
  const [cameraStatus, setCameraStatus] = useState('idle') // idle | starting | live | blocked
  const [cameraError, setCameraError] = useState('')
  const [captured, setCaptured] = useState(null)
  const [detections, setDetections] = useState([])
  const [detectError, setDetectError] = useState('')
  const [detecting, setDetecting] = useState(false)
  const [modelState, setModelState] = useState('loading')
  const [modelError, setModelError] = useState('')
  const [modelInfo, setModelInfo] = useState(null)
  const [available, setAvailable] = useState(null)
  const [recognition, setRecognition] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [manualOpen, setManualOpen] = useState(false)
  const [manualItems, setManualItems] = useState([])
  const [weightInput, setWeightInput] = useState('')
  const [safety, setSafety] = useState(() => guardStatus(null))
  const [safetyNotice, setSafetyNotice] = useState(null)
  const [screening, setScreening] = useState(false)
  // Detailed reading of the photo from the server-side analysis: ingredients,
  // salt, water, vitamins and minerals. Kept separate from on-device detection so
  // one failing never hides the other.
  const [analysis, setAnalysis] = useState(null)
  const [analysisState, setAnalysisState] = useState('idle') // idle | running | ready | empty | error
  const [analysisError, setAnalysisError] = useState('')
  // The second stage: what the web says this food is made of and contains, and
  // how it was merged into the photo reading.
  const [researchState, setResearchState] = useState('idle') // idle | running | ready | error
  const [researchError, setResearchError] = useState('')

  const useOz = profile?.units === 'oz'
  const presets = useOz ? OZ_PRESETS : GRAM_PRESETS
  const enteredGrams = useMemo(() => {
    const value = Number(weightInput)
    if (!Number.isFinite(value) || value <= 0) return null
    return Math.round(useOz ? value * OZ_GRAMS : value)
  }, [weightInput, useOz])
  const enteredLabel = weightInput ? `${weightInput} ${useOz ? 'oz' : 'g'}` : ''

  const releaseStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) videoRef.current.srcObject = null
  }, [])

  // Drop a rejected frame everywhere it could live: the canvas the models read,
  // the preview, the weight draft and the scan the results page would have
  // saved. Nothing from a rejected photo reaches a meal or the history.
  const rejectPhoto = useCallback(
    (notice) => {
      setCaptured(null)
      setDetections([])
      setRecognition(null)
      setWeightInput('')
      setDetectError('')
      setAnalysis(null)
      setAnalysisState('idle')
      setAnalysisError('')
      setResearchState('idle')
      setResearchError('')
      frameRef.current = null
      setPendingScan(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      setSafetyNotice(notice)
    },
    [setPendingScan],
  )

  /**
   * Screen a frame before it is shown or analysed. Sensitive content is
   * rejected, counted against the account, and the block is applied once two
   * have been submitted inside a day.
   */
  const screenFrame = useCallback(
    async (canvas) => {
      const status = guardStatus(uid)
      setSafety(status)
      if (status.blocked) {
        setSafetyNotice({ kind: 'blocked', remainingMs: status.remainingMs })
        return false
      }
      setScreening(true)
      try {
        const verdict = await screenPhoto(canvas)
        if (verdict.sensitive) {
          const next = registerSensitivePhoto(uid)
          setSafety(next)
          rejectPhoto({
            kind: 'sensitive',
            category: verdict.category,
            blocked: next.blocked,
            remainingMs: next.remainingMs,
            strikes: next.strikes,
          })
          return false
        }
        return true
      } catch {
        // The classifier could not run. Say so rather than claim the photo was
        // checked; the food analysis itself is unaffected.
        setSafetyNotice({ kind: 'unavailable' })
        return true
      } finally {
        setScreening(false)
      }
    },
    [rejectPhoto, uid],
  )

  useEffect(() => {
    const status = guardStatus(uid)
    setSafety(status)
    if (!status.blocked) return undefined
    const timer = setTimeout(() => setSafety(guardStatus(uid)), status.remainingMs + 1000)
    return () => clearTimeout(timer)
  }, [uid, safety.blockedUntil])

  const startModels = useCallback(() => {
    setModelState('loading')
    setModelError('')
    return loadDetectionModels()
      .then(() => {
        setModelInfo(foodModelInfo())
        setAvailable(detectionAvailability())
        setModelState('ready')
      })
      .catch((err) => {
        setModelState('error')
        setModelError(err?.message || 'The food model could not be loaded.')
      })
  }, [])

  useEffect(() => {
    startModels()
  }, [startModels])

  useEffect(() => () => releaseStream(), [releaseStream])

  const startCamera = async () => {
    setCameraError('')
    if (safety.blocked) {
      setSafetyNotice({ kind: 'blocked', remainingMs: safety.remainingMs })
      return
    }
    if (mode !== 'camera') {
      setMode('camera')
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus('blocked')
      setCameraError(
        'This browser does not expose a camera API. Make sure the page is served over https or localhost, or upload a photo instead.',
      )
      return
    }
    setCameraStatus('starting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setCameraStatus('live')
    } catch (err) {
      releaseStream()
      setCameraStatus('blocked')
      setCameraError(cameraErrorMessage(err))
    }
  }

  const stopCamera = () => {
    releaseStream()
    setCameraStatus('idle')
  }

  const resetCapture = () => {
    setCaptured(null)
    setDetections([])
    setRecognition(null)
    setDetectError('')
    setManualItems([])
    setWeightInput('')
    setAnalysis(null)
    setAnalysisState('idle')
    setAnalysisError('')
    setResearchState('idle')
    setResearchError('')
    frameRef.current = null
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const captureMeal = async () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) {
      setCameraError('The camera is not ready yet. Wait for the preview, then try again.')
      return
    }
    const canvas = frameCanvas(video)
    setSafetyNotice(null)
    const accepted = await screenFrame(canvas)
    if (!accepted) {
      releaseStream()
      setCameraStatus('idle')
      return
    }
    frameRef.current = canvas
    const { dataUrl } = await compressImage(canvas, canvas.width, 0.7)
    setCaptured({ url: dataUrl, width: canvas.width, height: canvas.height })
    setDetections([])
    setDetectError('')
    releaseStream()
    setCameraStatus('idle')
  }

  const handleFile = async (file) => {
    setUploadError('')
    if (safety.blocked) {
      setSafetyNotice({ kind: 'blocked', remainingMs: safety.remainingMs })
      return
    }
    const invalid = validateImageFile(file)
    if (invalid) {
      setUploadError(invalid)
      return
    }
    try {
      const { img, url } = await fileToImage(file)
      // Decode once into a capped canvas: the model never needs the full frame.
      const canvas = frameCanvas(img)
      URL.revokeObjectURL(url)
      // Screen the frame before it is shown, compressed or analysed, so a
      // rejected photo leaves nothing behind.
      setSafetyNotice(null)
      const accepted = await screenFrame(canvas)
      if (!accepted) return
      frameRef.current = canvas
      const { dataUrl } = await compressImage(canvas, canvas.width, 0.7)
      setCaptured({ url: dataUrl, width: canvas.width, height: canvas.height })
      setDetections([])
      setDetectError('')
      setMode('upload')
      releaseStream()
      setCameraStatus('idle')
    } catch (err) {
      setUploadError(err.message || 'That image could not be read.')
    }
  }

  const analyze = async () => {
    if (!frameRef.current || !captured) {
      setDetectError('Capture or upload an image first.')
      return
    }
    setDetecting(true)
    setDetectError('')
    setDetections([])
    setRecognition(null)
    setAnalysis(null)
    setAnalysisError('')
    setAnalysisState('running')
    setResearchState('idle')
    setResearchError('')

    // The on-device models and the server-side photo analysis run at the same
    // time: the local pass names the dish and draws its box, the analysis reads
    // the ingredients, salt, water and micronutrients for the portion it sees.
    const [ai, local] = await Promise.allSettled([
      analyzeFoodPhoto(captured.url),
      detectFood(frameRef.current),
    ])

    const reading = ai.status === 'fulfilled' ? ai.value : null
    const analysisFoundFood = Boolean(reading?.foods?.length)

    if (reading) {
      setAnalysis(reading)
      setAnalysisState(analysisFoundFood ? 'ready' : 'empty')
    } else {
      setAnalysisState('error')
      setAnalysisError(ai.reason?.message || 'The detailed photo analysis could not be completed.')
    }

    try {
      if (local.status === 'rejected') throw local.reason
      const { detections: found, recognition: guess } = local.value
      // Nothing edible was found anywhere: reject the photo instead of letting it
      // flow on to a nutrition page built from no evidence.
      if (!found.some((det) => det.supported && det.foodId) && !analysisFoundFood) {
        setDetecting(false)
        rejectPhoto({
          kind: 'no-food',
          closest: guess?.name || null,
          probability: guess?.probability || 0,
        })
        return
      }
      setDetections(found)
      setRecognition(guess)
    } catch (err) {
      setDetectError(
        err?.message?.includes('fetch') || err?.message?.includes('Failed')
          ? 'The detection model could not be downloaded. Check your internet connection and try again.'
          : `Detection failed: ${err.message || 'unknown error'}`,
      )
    } finally {
      setDetecting(false)
    }

    // Second stage: look the identified foods up on the web, then merge that
    // record with the photo reading. A failed lookup never discards the reading.
    if (!analysisFoundFood) return
    setResearchState('running')
    try {
      const research = await researchFoods(
        reading.foods.map((food) => ({ name: food.name, grams: food.estimatedGrams })),
      )
      setAnalysis(mergeResearch(reading, research))
      setResearchState('ready')
    } catch (err) {
      if (err?.name === 'AbortError') return
      setResearchState('error')
      setResearchError(err?.message || 'The web check could not be completed.')
    }
  }

  const reviewResults = (extraItems = []) => {
    // A missing capture should not swallow the click: the plate can still be
    // built from the detections, it just has no image to show.
    const frame = captured || { url: null, width: 1, height: 1 }
    const seen = new Set()
    const items = []
    const unmatched = []
    const portions = portionsForDetections({ detections, captured, plateGrams: enteredGrams })
    // The photo reading names the food exactly and carries its own nutrient
    // figures for the portion it saw, so it becomes the plate whenever it found
    // something. The local detections stay on as boxes and confidence chips.
    const analysed = itemsFromAnalysis(analysis)

    for (const det of analysed.length ? [] : detections) {
      const portion = portions.get(det.id)
      const food = portion?.food || null
      if (food) {
        if (seen.has(food.id)) continue
        seen.add(food.id)
        items.push(
          withIngredients({
            id: uid(),
            foodId: food.id,
            name: food.name,
            category: food.category,
            emoji: food.emoji,
            grams: portion.grams,
            per100: food.per100,
            confidence: det.confidence,
            source: 'detected',
            bbox: det.bbox,
            estimate: portion.estimate,
          }),
        )
      } else {
        unmatched.push(det)
      }
    }

    for (const item of analysed) items.push(item)
    for (const item of extraItems) if (!items.some((i) => i.name === item.name)) items.push(item)

    setPendingScan({
      imageDataUrl: frame.url,
      width: frame.width,
      height: frame.height,
      detections,
      items,
      unmatched,
      source: mode === 'camera' ? 'camera' : 'upload',
      model: analysis?.foods?.length
        ? `Photo reading (${analysis.model || 'vision model'}) + on-device detector`
        : 'Trained food classifier + COCO-SSD',
      recognition,
      analysis,
      plateWeight: enteredGrams,
    })
    navigate('/confirm')
  }

  const addManualToDraft = (food) => {
    setManualItems((prev) => {
      if (prev.some((i) => i.foodId === food.id)) return prev
      return [
        ...prev,
        withIngredients({
          id: uid(),
          foodId: food.id,
          name: food.name,
          category: food.category,
          emoji: food.emoji,
          grams: food.serving,
          per100: food.per100,
          confidence: null,
          source: 'manual',
        }),
      ]
    })
    setManualOpen(false)
  }

  const supportedCount = detections.filter((d) => d.supported).length

  // The pipeline as it actually stands, not a timed animation: each stage
  // reports the state of the work it is responsible for.
  const scanSteps = [
    {
      key: 'plate',
      label: 'Recognising the food on the plate',
      detail: 'on-device model',
      state: detecting
        ? 'running'
        : detections.length || analysis?.foods?.length
          ? 'done'
          : 'waiting',
    },
    {
      key: 'reading',
      label: 'Reading portion, ingredients and nutrients',
      detail: 'photo analysis',
      state:
        analysisState === 'running'
          ? 'running'
          : analysisState === 'ready'
            ? 'done'
            : analysisState === 'empty'
              ? 'skipped'
              : analysisState === 'error'
                ? 'failed'
                : 'waiting',
    },
    {
      key: 'web',
      label: 'Matching the food on the web',
      detail: 'published food records',
      state:
        researchState === 'running'
          ? 'running'
          : researchState === 'ready'
            ? 'done'
            : researchState === 'error'
              ? 'failed'
              : 'waiting',
    },
    {
      key: 'combine',
      label: 'Combining both into one result',
      state:
        researchState === 'ready' ? 'done' : researchState === 'error' ? 'skipped' : 'waiting',
    },
  ]
  const scanRunning = detecting || analysisState === 'running' || researchState === 'running'

  // Ingredient composition of the recognised dishes, scaled to the weight typed
  // for the plate (or to the heuristic estimates when no weight was given).
  const portionIngredients = useMemo(() => {
    if (!captured) return []
    const portions = portionsForDetections({ detections, captured, plateGrams: enteredGrams })
    const list = [...portions.values()].map((p) => ({ foodId: p.food.id, grams: p.grams, name: p.food.name }))
    const seen = new Set(list.map((i) => i.foodId))
    for (const item of manualItems) {
      if (item?.foodId && !seen.has(item.foodId)) {
        list.push({ foodId: item.foodId, grams: item.grams, name: item.name })
        seen.add(item.foodId)
      }
    }
    return ingredientsForItems(list)
  }, [captured, detections, manualItems, enteredGrams])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <LuxeHeading
          eyebrow="The food atelier"
          title="Scan a plate"
          accent="in fine detail"
          subtitle="Use your camera or upload a photo. Dish recognition runs on your device, and the photo is also analysed for its ingredients, salt, water, vitamins and minerals."
        />
        <div className="flex items-center gap-2">
          <ModelBadge state={modelState} info={modelInfo} />
          <Badge tone="outline">
            <Sparkles size={11} /> On-device food model
          </Badge>
        </div>
      </div>

      {safety.blocked ? (
        <div className="rounded-2xl border border-[#E7C7C1] bg-[#FCF1EF] px-4 py-3.5">
          <div className="flex items-start gap-3">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-[#A33A2B]" />
            <div className="text-[12.5px] leading-relaxed text-[#7E3225]">
              <p className="text-[13px] font-bold">
                Scanning paused for {remainingLabel(safety.remainingMs)}
              </p>
              <p className="mt-1">
                Two sensitive photos were submitted from this account within 24 hours, so the
                scanner is paused until {new Date(safety.blockedUntil).toLocaleString()}. Both
                photos were deleted and nothing was saved to your history.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {safetyNotice?.kind === 'sensitive' ? (
        <div className="rounded-2xl border border-[#E7C7C1] bg-[#FCF1EF] px-4 py-3.5">
          <div className="flex items-start gap-3">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-[#A33A2B]" />
            <div className="text-[12.5px] leading-relaxed text-[#7E3225]">
              <p className="text-[13px] font-bold">That photo was not accepted</p>
              <p className="mt-1">
                It was flagged as {categoryLabel(safetyNotice.category)}. The photo has been deleted,
                nothing was saved to your history, and no nutrition was analysed.
              </p>
              <p className="mt-1 font-semibold">
                {safetyNotice.blocked
                  ? `That was the second sensitive photo within 24 hours, so scanning is paused for ${remainingLabel(safetyNotice.remainingMs)}.`
                  : `This is sensitive photo ${safetyNotice.strikes} of 2 within 24 hours — a second one pauses the scanner for a day.`}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {safetyNotice?.kind === 'no-food' ? (
        <div className="rounded-2xl border border-[#E6D6AE] bg-[#FBF6E7] px-4 py-3.5">
          <div className="flex items-start gap-3">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-[#8A6417]" />
            <div className="text-[12.5px] leading-relaxed text-[#7E5F1C]">
              <p className="text-[13px] font-bold">No food was found in that photo</p>
              <p className="mt-1">
                The photo was discarded and nothing was saved to your history.
                {safetyNotice.closest
                  ? ` The closest thing the model could name was “${safetyNotice.closest}” at ${Math.round(safetyNotice.probability * 100)}%, which is not recognisable food.`
                  : ''}
                {' '}Point the camera at the plate itself, or add the food manually.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {safetyNotice?.kind === 'unavailable' ? (
        <div className="rounded-2xl border border-[#E6D6AE] bg-[#FBF6E7] px-4 py-3.5">
          <div className="flex items-start gap-3">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-[#8A6417]" />
            <div className="text-[12.5px] leading-relaxed text-[#7E5F1C]">
              <p className="text-[13px] font-bold">The sensitive-content check could not run</p>
              <p className="mt-1">
                This photo was analysed without it. Every photo is normally checked on this device
                before it is shown; reload the page to bring the check back.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <Card className="p-4 sm:p-5">
          {/* Source switch */}
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-sand p-1">
              <button
                onClick={() => {
                  setMode('camera')
                  resetCapture()
                }}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition ${
                  mode === 'camera' ? 'bg-white text-forest shadow-sm' : 'text-muted hover:text-ink'
                }`}
              >
                <Camera size={14} /> Camera
              </button>
              <button
                onClick={() => {
                  setMode('upload')
                  resetCapture()
                  releaseStream()
                  setCameraStatus('idle')
                }}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition ${
                  mode === 'upload' ? 'bg-white text-forest shadow-sm' : 'text-muted hover:text-ink'
                }`}
              >
                <Upload size={14} /> Upload
              </button>
            </div>
            <p className="hidden text-[11px] text-muted sm:block">
              {mode === 'camera' ? 'Live camera preview' : 'JPG, PNG or WebP up to 12 MB'}
            </p>
          </div>

          {/* Stage */}
          <LuxeFrame className="mt-4">
            <div className="luxe-plate">
            {captured ? (
              <div className="p-2">
                <DetectionOverlay
                  src={captured.url}
                  alt="Captured meal"
                  detections={detections}
                  width={captured.width}
                  height={captured.height}
                  className="max-h-[54vh] bg-[#101613]"
                />
              </div>
            ) : mode === 'camera' ? (
              <div className="relative aspect-[4/3] w-full">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`h-full w-full object-cover ${cameraStatus === 'live' ? '' : 'opacity-0'}`}
                />
                {cameraStatus !== 'live' ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
                    {cameraStatus === 'starting' ? (
                      <>
                        <Loader2 size={26} className="animate-spin text-lime" />
                        <p className="text-[13px] font-semibold text-cream">Starting camera…</p>
                        <p className="max-w-xs text-[11.5px] text-cream/60">
                          Allow camera access when your browser asks.
                        </p>
                      </>
                    ) : (
                      <>
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-lime">
                          <Camera size={22} />
                        </span>
                        <p className="text-[14px] font-bold text-cream">Camera is off</p>
                        <p className="max-w-xs text-[11.5px] leading-relaxed text-cream/60">
                          Start the camera and point it at your plate. Frames are processed locally in this
                          browser.
                        </p>
                        <Button variant="lime" size="sm" onClick={startCamera} disabled={cameraStatus === 'starting'}>
                          <Camera size={14} /> Start camera
                        </Button>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="pointer-events-none absolute inset-4 rounded-xl border border-lime/40">
                      <span className="absolute -top-px left-4 h-3 w-6 border-x-2 border-t-2 border-lime" />
                    </div>
                    <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-ink/60 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-cream backdrop-blur">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime" /> Live
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragging(false)
                  const file = e.dataTransfer.files?.[0]
                  if (file) handleFile(file)
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-3 px-6 text-center transition ${
                  dragging ? 'bg-forest/40' : 'bg-[#101613] hover:bg-[#151d19]'
                }`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-lime">
                  <ImagePlus size={22} />
                </span>
                <p className="text-[14px] font-bold text-cream">Drop a food photo here</p>
                <p className="max-w-xs text-[11.5px] leading-relaxed text-cream/60">
                  or click to browse. JPG, JPEG, PNG and WebP up to {MAX_FILE_MB} MB.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleFile(file)
                  }}
                />
              </div>
            )}
            </div>
          </LuxeFrame>

          {/* Plate weight */}
          {captured ? (
            <div className="mt-3 rounded-xl border border-line bg-white px-3.5 py-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <label htmlFor="plate-weight" className="label mb-1.5 block">
                    Weight of the food in this photo
                  </label>
                  <div className="relative w-[168px]">
                    <input
                      id="plate-weight"
                      type="number"
                      min={1}
                      step={useOz ? 1 : 10}
                      inputMode="decimal"
                      value={weightInput}
                      onChange={(e) => setWeightInput(e.target.value)}
                      placeholder={useOz ? 'e.g. 9' : 'e.g. 250'}
                      className="field h-10 pr-10 text-[14px] font-semibold tabular-nums"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11.5px] font-semibold text-muted">
                      {useOz ? 'oz' : 'g'}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {presets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setWeightInput(String(preset))}
                      className={`rounded-lg border px-2.5 py-1.5 text-[11.5px] font-semibold tabular-nums transition focus-ring ${
                        Number(weightInput) === preset
                          ? 'border-moss/50 bg-limeSoft text-forest'
                          : 'border-line bg-white text-muted hover:border-moss/40 hover:text-ink'
                      }`}
                    >
                      {preset} {useOz ? 'oz' : 'g'}
                    </button>
                  ))}
                  {weightInput ? (
                    <button
                      type="button"
                      onClick={() => setWeightInput('')}
                      className="rounded-lg px-2 py-1.5 text-[11px] font-bold text-moss underline decoration-moss/30 underline-offset-2 focus-ring"
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                {enteredGrams
                  ? detections.length
                    ? `Each recognised dish is portioned from this ${enteredLabel} plate, and the ingredient amounts below are scaled to match.`
                    : `Detect the food and it will be portioned from this ${enteredLabel} plate.`
                  : detections.length
                    ? 'No weight entered, so each dish keeps its typical serving. Add the real weight to scale the ingredients and nutrition.'
                    : 'Type the weight you are about to eat, then detect. Leave it empty to use typical serving sizes.'}
              </p>
            </div>
          ) : null}

          {/* Camera error */}
          {cameraError ? (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#E7C7C1] bg-[#FCF1EF] px-3.5 py-3">
              <ShieldAlert size={15} className="mt-0.5 shrink-0 text-[#A33A2B]" />
              <div className="text-[12px] leading-relaxed text-[#7E3225]">
                <p className="font-bold">Camera unavailable</p>
                <p>{cameraError}</p>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={startCamera}
                    className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#7E3225] shadow-sm"
                  >
                    Try again
                  </button>
                  <button
                    onClick={() => {
                      setMode('upload')
                      setCameraError('')
                    }}
                    className="rounded-lg px-2.5 py-1 text-[11px] font-bold underline decoration-[#7E3225]/40 underline-offset-2"
                  >
                    Upload instead
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {uploadError ? (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#E7C7C1] bg-[#FCF1EF] px-3.5 py-3 text-[12px] text-[#7E3225]">
              <ShieldAlert size={15} className="mt-0.5 shrink-0" />
              <p>{uploadError}</p>
            </div>
          ) : null}

          {modelState === 'error' ? (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#E7C7C1] bg-[#FCF1EF] px-3.5 py-3">
              <ShieldAlert size={15} className="mt-0.5 shrink-0 text-[#A33A2B]" />
              <div className="text-[12px] leading-relaxed text-[#7E3225]">
                <p className="font-bold">Food model unavailable</p>
                <p>{modelError}</p>
                <p className="mt-1">
                  The model files are downloaded once and then reused. Check your connection, then load them
                  again.
                </p>
                <button
                  onClick={startModels}
                  className="mt-2 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#7E3225] shadow-sm"
                >
                  Try loading again
                </button>
              </div>
            </div>
          ) : null}

          {modelState === 'ready' && available && !available.classifier ? (
            <p className="mt-3 rounded-xl border border-[#E6D6AE] bg-[#FBF6E7] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[#7E5F1C]">
              The dish classifier could not be loaded, so only fresh produce found by COCO-SSD can be
              recognised right now. Add other foods manually, or reload the page to try again.
            </p>
          ) : null}

          {detectError ? (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#E7C7C1] bg-[#FCF1EF] px-3.5 py-3 text-[12px] text-[#7E3225]">
              <ShieldAlert size={15} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-bold">Analysis failed</p>
                <p>{detectError}</p>
              </div>
            </div>
          ) : null}

          {/* Controls */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {mode === 'camera' && !captured ? (
              cameraStatus === 'live' ? (
                <>
                  <Button onClick={captureMeal} size="md">
                    <CircleDot size={16} /> Capture meal
                  </Button>
                  <Button variant="secondary" size="md" onClick={stopCamera}>
                    <CameraOff size={16} /> Stop camera
                  </Button>
                </>
              ) : (
                <Button
                  onClick={startCamera}
                  size="md"
                  disabled={cameraStatus === 'starting' || safety.blocked}
                >
                  <Camera size={16} /> {cameraStatus === 'starting' ? 'Starting…' : 'Start camera'}
                </Button>
              )
            ) : null}

            {captured ? (
              <>
                <Button
                  onClick={analyze}
                  size="md"
                  disabled={detecting || screening || modelState === 'error' || safety.blocked}
                >
                  {detecting ? <Loader2 size={16} className="animate-spin" /> : <ScanLine size={16} />}
                  {detecting ? 'Detecting food…' : detections.length ? 'Detect again' : 'Detect food'}
                </Button>
                <Button variant="secondary" size="md" onClick={resetCapture} disabled={detecting}>
                  <RefreshCw size={16} /> Retake
                </Button>
                <Button variant="ghost" size="md" onClick={() => setManualOpen(true)}>
                  <Plus size={16} /> Add item manually
                </Button>
              </>
            ) : null}

            {!captured && mode === 'upload' ? (
              <Button
                variant="secondary"
                size="md"
                onClick={() => fileInputRef.current?.click()}
                disabled={safety.blocked}
              >
                <ImagePlus size={16} /> Choose a photo
              </Button>
            ) : null}
          </div>

          {screening ? (
            <div className="mt-4 flex items-center gap-2 text-[12px] font-semibold text-moss">
              <Loader2 size={13} className="animate-spin" /> Checking this photo is safe to use…
            </div>
          ) : null}

          {detecting ? (
            <div className="mt-4 space-y-2">
              <div className="flex items-center gap-2 text-[12px] font-semibold text-moss">
                <Loader2 size={13} className="animate-spin" /> Recognising the food in your image…
              </div>
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-3/4" />
            </div>
          ) : null}

          {/* Detected summary */}
          {detections.length > 0 || manualItems.length > 0 || analysisState === 'ready' ? (
            <div className="mt-4 rounded-xl border border-line bg-sand/40 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[12px] font-bold text-ink">
                  {analysis?.foods?.length || supportedCount} recognised food
                  {(analysis?.foods?.length || supportedCount) === 1 ? '' : 's'}
                  {manualItems.length ? ` · ${manualItems.length} added manually` : ''}
                </p>
                <Badge tone="lime">
                  <Check2 /> ready to review
                </Badge>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {detections.map((det) => (
                  <span
                    key={det.id}
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                      det.supported ? 'bg-white text-forest' : 'bg-[#FBF0D8] text-[#8A6417]'
                    }`}
                  >
                    {det.label} · {det.confidence}%
                    {det.supported ? '' : ' · not in database'}
                  </span>
                ))}
                {manualItems.map((item) => (
                  <span
                    key={item.id}
                    className="flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-forest"
                  >
                    {item.name}
                    <button
                      onClick={() => setManualItems((prev) => prev.filter((i) => i.id !== item.id))}
                      aria-label={`Remove ${item.name}`}
                      className="text-muted hover:text-[#A33A2B]"
                    >
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
              {portionIngredients.length ? (
                <div className="mt-3 border-t border-giltSoft/70 pt-2.5">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-gilt">
                    Ingredients on the plate
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {portionIngredients.map((ingredient) => (
                      <span key={ingredient.name} className="luxe-chip">
                        {ingredient.name}
                        <span>{ingredient.grams} g</span>
                      </span>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
                    From the reference preparation of each recognised dish, scaled to{' '}
                    {enteredGrams ? `the ${enteredLabel} plate you entered` : 'the typical serving weight'}.
                  </p>
                </div>
              ) : null}
              <Button className="mt-3" size="sm" onClick={() => reviewResults(manualItems)}>
                Review nutrition <Sparkles size={14} />
              </Button>
            </div>
          ) : null}

          {!detecting && !detections.length && recognition && !manualItems.length ? (
            <div className="mt-4 rounded-xl border border-[#E6D6AE] bg-[#FBF6E7] px-3.5 py-3">
              <p className="text-[12px] font-bold text-[#7E5F1C]">No confident match</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-[#7E5F1C]">
                The closest class was &ldquo;{recognition.name}&rdquo; at{' '}
                {Math.round(recognition.probability * 100)}% confidence. A dish is only reported at{' '}
                {Math.round(RECOGNITION_FLOOR * 100)}% or above, so this photo is not clear enough to
                analyse — add the food manually rather than relying on a guess.
              </p>
            </div>
          ) : null}
        </Card>

        {/* Side column */}
        <div className="space-y-4">
          <FoodSamples />
        </div>
      </div>

      {scanRunning ? (
        <Card className="p-4 sm:p-5">
          <ProcessingSteps
            title="Working through this photo"
            subtitle="The plate is read here, its published record is looked up on the web, and the two are combined into the figures below."
            steps={scanSteps}
            className="border-0 bg-transparent px-0 py-0"
          />
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        </Card>
      ) : null}

      {analysisState === 'ready' ? <FoodAnalysisPanel analysis={analysis} /> : null}

      {researchState === 'error' ? (
        <Card className="border-[#E6D6AE] bg-[#FBF6E7] p-4">
          <p className="text-[12.5px] font-bold text-[#7E5F1C]">The web check is unavailable</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#7E5F1C]">
            {researchError} The photo reading above is unaffected — retry with “Detect again” to check
            the web again.
          </p>
        </Card>
      ) : null}

      {analysisState === 'empty' ? (
        <Card className="border-[#E6D6AE] bg-[#FBF6E7] p-4">
          <p className="text-[12.5px] font-bold text-[#7E5F1C]">The photo analysis saw no food</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#7E5F1C]">
            {analysis?.notes ||
              'No dish could be read in this photo, so no ingredient or nutrient breakdown was produced.'}
          </p>
        </Card>
      ) : null}

      {analysisState === 'error' ? (
        <Card className="border-[#E6D6AE] bg-[#FBF6E7] p-4">
          <p className="text-[12.5px] font-bold text-[#7E5F1C]">
            The detailed photo analysis is unavailable
          </p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#7E5F1C]">
            {analysisError} Detection on your device still works, so the dish recognition above is
            unaffected; retry with “Detect again” to ask for the breakdown once more.
          </p>
        </Card>
      ) : null}

      <FoodSearchDialog
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        onSelect={(food) => {
          if (captured) {
            addManualToDraft(food)
          } else {
            setPendingScan({
              imageDataUrl: null,
              width: 1,
              height: 1,
              detections: [],
              items: [
                withIngredients({
                  id: uid(),
                  foodId: food.id,
                  name: food.name,
                  category: food.category,
                  emoji: food.emoji,
                  grams: food.serving,
                  per100: food.per100,
                  confidence: null,
                  source: 'manual',
                }),
              ],
              unmatched: [],
              source: 'manual',
              model: null,
            })
            setManualOpen(false)
            navigate('/results')
          }
        }}
      />
    </div>
  )
}

function ModelBadge({ state, info }) {
  if (state === 'ready') {
    // The accuracy is the head's measured score on Food-101's official test
    // split, which no training run sees. Shown so a prediction can be judged
    // against a real number instead of an implied certainty.
    const exact = info?.testTop1 ? Math.round(info.testTop1 * 100) : null
    const near = info?.testTop3 ? Math.round(info.testTop3 * 100) : null
    return (
      <span
        title={
          exact && near
            ? `Trained on ${(info.trainSamples + info.valSamples).toLocaleString()} labelled Food-101 photos. On the ${info.testSamples.toLocaleString()} held-out test photos: ${exact}% exact, ${near}% in the top three.`
            : undefined
        }
      >
        <Badge tone="green">
          <span className="h-1.5 w-1.5 rounded-full bg-moss" /> Food model ready
          {exact ? ` · ${exact}% exact` : ''}
        </Badge>
      </span>
    )
  }
  if (state === 'error') {
    return (
      <Badge tone="danger">
        <ShieldAlert size={11} /> Model offline
      </Badge>
    )
  }
  return (
    <Badge tone="outline">
      <Loader2 size={11} className="animate-spin" /> Loading food model…
    </Badge>
  )
}

function Check2() {
  return <span aria-hidden="true">✓</span>
}
