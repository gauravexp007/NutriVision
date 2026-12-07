import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from './firebase.js'

// Cloud layout
//   users/{uid}                → profile settings for that account
//   users/{uid}/meals/{mealId} → one document per saved meal
//
// Photos are deliberately not uploaded: a meal photo is a base64 data URL that
// can easily be several hundred kilobytes, which would blow past Firestore's
// 1 MiB document limit. Photos stay in the browser; the nutrition data syncs.

// `research` is the compact web record behind a photo meal: a few hundred bytes
// of titles, links and ingredient names, kept so the dashboard can show it.
const SYNCED_MEAL_FIELDS = ['id', 'createdAt', 'dateKey', 'mealType', 'name', 'isSample', 'items', 'research']

function mealsCollection(uid) {
  return collection(db, 'users', uid, 'meals')
}

function clean(value) {
  // Firestore rejects `undefined`, so normalise through JSON.
  return JSON.parse(JSON.stringify(value))
}

export function mealPayload(meal) {
  const payload = { imageDataUrl: null }
  for (const field of SYNCED_MEAL_FIELDS) {
    if (meal[field] !== undefined) payload[field] = meal[field]
  }
  return clean(payload)
}

export function mealFingerprint(meal) {
  return JSON.stringify(mealPayload(meal))
}

export async function loadCloudMeals(uid) {
  const snapshot = await getDocs(mealsCollection(uid))
  const meals = snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id, imageDataUrl: null }))
  return meals.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

export async function saveCloudMeal(uid, meal) {
  const payload = mealPayload(meal)
  await setDoc(doc(db, 'users', uid, 'meals', meal.id), {
    ...payload,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteCloudMeal(uid, mealId) {
  await deleteDoc(doc(db, 'users', uid, 'meals', mealId))
}

export async function loadCloudProfile(uid) {
  const snapshot = await getDoc(doc(db, 'users', uid))
  if (!snapshot.exists()) return null
  return snapshot.data()?.profile || null
}

export async function saveCloudProfile(uid, profile) {
  await setDoc(
    doc(db, 'users', uid),
    { profile: clean(profile), updatedAt: serverTimestamp() },
    { merge: true },
  )
}

// Writes only what changed since the last successful sync so a normal edit is
// one small request instead of re-uploading the whole history.
export async function pushMealChanges(uid, meals, synced) {
  const current = new Map(meals.map((meal) => [meal.id, meal]))
  const writes = []

  for (const meal of meals) {
    if (synced.get(meal.id) !== mealFingerprint(meal)) {
      writes.push(saveCloudMeal(uid, meal).then(() => synced.set(meal.id, mealFingerprint(meal))))
    }
  }

  for (const id of [...synced.keys()]) {
    if (!current.has(id)) {
      writes.push(deleteCloudMeal(uid, id).then(() => synced.delete(id)))
    }
  }

  await Promise.all(writes)
}

export function cloudErrorMessage(error) {
  const code = error?.code || ''
  if (code === 'permission-denied') {
    return 'Firestore refused the request. Create the database and allow signed-in users to read and write their own records (Firebase console → Firestore Database → Rules).'
  }
  if (code === 'unavailable' || code === 'network-request-failed') {
    return 'Cloud sync is unreachable right now. Your meals are still saved in this browser and will sync next time.'
  }
  if (code === 'not-found' || code === 'failed-precondition') {
    return 'The Firestore database has not been created for this Firebase project yet (Firebase console → Firestore Database → Create database).'
  }
  if (code === 'unauthenticated') {
    return 'Cloud sync needs an active sign-in. Sign in again to resume syncing.'
  }
  if (code === 'resource-exhausted') {
    return 'The Firestore free quota for today has been reached. Meals stay saved in this browser.'
  }
  if (code) return `Cloud sync could not complete (${code}). Your meals are still saved in this browser.`
  return 'Cloud sync could not complete. Your meals are still saved in this browser.'
}
