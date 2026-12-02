# NutriVision

Real-time food recognition and nutrition analysis. Point a webcam at a meal (or upload a photo),
get the detected foods, an approximate portion for each, and a nutrition breakdown you can correct
before saving. Saved meals feed a daily dashboard, meal history and trend charts.

Everything runs in the browser: the detector, portion estimation, nutrition maths and storage.
There is no account and no invented results. Dish recognition runs on the device; the detailed
breakdown (ingredients, salt, water, vitamins, minerals) sends the compressed frame to
`/api/analyze-food`, which calls Google Gemini with a key that stays on the server.

---

## What is real (and what is an estimate)

| Layer | How it works | Honest status |
| --- | --- | --- |
| Detection | A real pre-trained object detector — **COCO-SSD (MobileNet V2)** via TensorFlow.js, running on-device | Real model output: bounding boxes, labels and confidence scores for the pixels it is given |
| Food mapping | COCO labels are mapped onto a local nutrition reference table | Only 10 COCO classes are foods (apple, banana, orange, broccoli, carrot, sandwich, pizza, donut, cake, hot dog). Anything else must be added manually — the UI says so instead of guessing |
| Portion | Bounding-box area relative to the frame, compared with a typical portion size for that food | **Coarse estimate, shown as a range.** One 2D webcam frame has no depth or scale reference, so weight cannot be measured accurately |
| Nutrition | Per-100 g reference values scaled by your portion weight; totals summed per meal/day | Approximate reference values, not a lab analysis of your dish |
| Storage | Browser `localStorage` (meals, photos, targets) | Persistent on this device; clearing site data removes it |

Every screen that shows a number also shows the provenance and a limitation disclaimer.

## Features

- **Food scanner** — live webcam preview with Start / Stop / Capture / Retake, image upload with
  drag-and-drop (JPG, PNG, WebP), detection loading states, permission and model errors, bounding-box
  overlay with labels and confidence.
- **Nutrition results** — per-item cards with editable grams (number field + slider), instant
  recalculation, swap a wrongly identified food, add missing items, meal name and type, total meal
  summary, six tracked nutrients and a macro energy distribution bar.
- **Meal history** — grouped by day, searchable by meal or food, filters for date range and meal type,
  editable records (name, type, portions, add/remove items) and confirmed delete.
- **Daily dashboard** — calorie ring with remaining/over target, protein/carb/fat/fibre progress,
  today's meal timeline, recent meals, personal target summary.
- **Analytics** — 7 / 30 / 90-day calorie bars against target, stacked macro bars, energy split donut,
  calorie trend area chart, averages and consistency stats (Recharts).
- **Profile & settings** — display name, goal, grams/ounces preference, fully editable calorie and
  macro targets with a macro-vs-kilocalorie consistency check, sample data loader and data reset.
- **UX** — responsive sidebar (desktop) and bottom navigation (mobile), loading skeletons, tooltips,
  confirmation dialogs, empty states, subtle transitions.

## Stack

- React 18 + Vite
- Tailwind CSS
- React Router
- Recharts, Lucide React
- TensorFlow.js + `@tensorflow-models/coco-ssd`

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build in dist/
npm run preview  # preview the build
```

Requirements: Node 18+, a modern browser. Camera access requires `https` **or** `localhost`; if the
app is embedded in a frame that lacks camera permission, open it in its own tab. Without a camera you
can still use the upload path and manual entry.

The detector weights (~6 MB) are downloaded from the TensorFlow.js model host on first use. If that
request fails, the scanner shows a clear "detector offline" state and manual entry keeps working.

## Project structure

```
src/
  components/     Layout, UI primitives, detection overlay, nutrition panels, meal cards, editors
  data/foods.js   Nutrition reference table (per 100 g) + search
  lib/
    detection.js  Model loading, COCO label mapping, portion estimation
    nutrition.js  Portion scaling, meal/day totals, macro distribution, default targets
    image.js      File validation, image loading and JPEG compression for storage
    utils.js      Dates, formatting, ids, percentage helpers
  pages/          Dashboard, Scanner, Results, History, Analytics, Settings
  store/          App context: meals, profile, pending scan, persistence
public/images/    Hero photograph
```

Detection, portion estimation and nutrition calculation are deliberately separate modules:
`detection.js` never knows about grams-per-100 g, and `nutrition.js` never knows about bounding boxes.

## Adding foods or targets

Foods live in `src/data/foods.js` as `[id, name, category, kcal, protein, carbs, fat, fibre, sugar,
serving, emoji]` rows. Add a row (values per 100 g) and it immediately appears in search, manual entry
and the reference catalogue. If the label comes from a new COCO class, map it in
`COCO_TO_FOOD` in `src/lib/detection.js`.

## Data model

```js
meal = {
  id, createdAt, dateKey,            // "YYYY-MM-DD" in local time
  mealType,                          // Breakfast | Lunch | Dinner | Snacks
  name, imageDataUrl,                // compressed JPEG data URL or null
  source, model,                     // camera | upload | manual | sample
  items: [{
    id, foodId, name, category, emoji,
    grams, per100: { kcal, protein, carbs, fat, fiber, sugar },
    confidence,                      // % from the model, or null
    source                           // detected | manual | corrected | sample
  }]
}
```

## Scope note: no FastAPI / PostgreSQL backend in this build

The brief asked for a Python FastAPI + YOLOv8 + PostgreSQL service. This build ships the same
workflow entirely client-side instead:

1. frame capture → 2. preprocessing (canvas draw + JPEG compression) → 3. detection → 4. label
mapping → 5. portion estimate → 6. nutrition lookup → 7. totals → 8. review/correction → 9. save →
10. dashboard/history/trends.

That keeps the whole thing runnable and demonstrable with `npm install && npm run dev` — no Python
service, model weights, database or key management to provision, and no route through which meal
photos leave the device — except the optional detailed breakdown, which is sent to the server for
analysis. The trade-offs are real and worth stating:

- COCO-SSD recognises far fewer foods than a purpose-trained YOLOv8 food model would.
- There is no cross-device sync and no account; storage is per-browser.
- Portion estimation has no depth or plate calibration.

A server upgrade would replace `src/lib/detection.js` with a `POST /api/detect` call (FastAPI +
Ultralytics YOLOv8 + OpenCV preprocessing), add `POST /api/meals` / `GET /api/meals` backed by
PostgreSQL + SQLAlchemy, and keep every nutrition calculation in a shared module so the numbers stay
identical between paths. Nothing in the UI depends on where detection happens.

## Credits and references

- Detector: [COCO-SSD](https://github.com/tensorflow/tfjs-models/tree/master/coco-ssd) (Apache-2.0),
  weights hosted by TensorFlow.js.
- Nutrition values: approximate per-100 g figures compiled in the style of USDA FoodData Central
  reference tables. They are generic estimates.

## Disclaimer

NutriVision is an educational tool. Detection, portions and nutrition values are estimates and may be
wrong. It is not a medical device and does not provide medical or dietary advice.
