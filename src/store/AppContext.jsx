import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { FOOD_BY_ID } from '../data/foods.js'
import { PROFILE_DEFAULT_TARGETS, sumNutrition } from '../lib/nutrition.js'
import { dateKey, uid as newId } from '../lib/utils.js'
import {
  cloudErrorMessage,
  loadCloudMeals,
  loadCloudProfile,
  mealFingerprint,
  pushMealChanges,
  saveCloudProfile,
} from '../lib/cloudStore.js'

const MEALS_KEY = 'nutrivision.meals.v2'
const PROFILE_KEY = 'nutrivision.profile.v2'

// Storage is scoped per account so two people signing in on the same browser
// never see each other's meals.
function scopedKey(key, uid) {
  return uid ? `${key}.${uid}` : `${key}.guest`
}

const DEFAULT_PROFILE = {
  name: '',
  units: 'g',
  targets: { ...PROFILE_DEFAULT_TARGETS },
  targetsCustomised: false,
  goal: 'Balanced eating',
}

function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    // Most likely a quota error caused by stored meal photos.
    try {
      const trimmed = Array.isArray(value)
        ? value.map((m, i) => (i < 6 ? m : { ...m, imageDataUrl: null }))
        : value
      window.localStorage.setItem(key, JSON.stringify(trimmed))
      return true
    } catch {
      return false
    }
  }
}

function sampleMeals() {
  const make = (daysAgo, hour, mealType, items, name) => {
    const created = new Date()
    created.setDate(created.getDate() - daysAgo)
    created.setHours(hour, 15, 0, 0)
    return {
      id: newId(),
      createdAt: created.toISOString(),
      dateKey: dateKey(created),
      mealType,
      name,
      isSample: true,
      imageDataUrl: null,
      items: items.map(([foodId, grams]) => {
        const food = FOOD_BY_ID[foodId]
        return {
          id: newId(),
          foodId,
          name: food.name,
          category: food.category,
          emoji: food.emoji,
          grams,
          per100: food.per100,
          source: 'sample',
          confidence: null,
        }
      }),
    }
  }
  return [
    make(0, 8, 'Breakfast', [['oats', 60], ['banana', 110], ['yogurt', 120]], 'Oats with banana'),
    make(0, 13, 'Lunch', [['chicken', 140], ['rice', 170], ['broccoli', 90]], 'Chicken rice bowl'),
    make(1, 8, 'Breakfast', [['egg', 110], ['bread', 60], ['avocado', 70]], 'Eggs on toast'),
    make(1, 19, 'Dinner', [['salmon', 150], ['sweet potato', 180], ['spinach', 70]], 'Salmon & greens'),
    make(2, 13, 'Lunch', [['pizza', 250], ['lettuce', 60]], 'Pizza lunch'),
    make(3, 9, 'Breakfast', [['yogurt', 170], ['blueberry', 80], ['almonds', 25]], 'Yoghurt & berries'),
    make(4, 20, 'Dinner', [['pasta', 220], ['tomato', 100], ['cheddar', 25]], 'Tomato pasta'),
    make(5, 12, 'Lunch', [['sandwich', 190], ['apple', 150]], 'Sandwich & apple'),
  ]
}

const AppContext = createContext(null)

export function AppProvider({ children, uid = null }) {
  const mealsKey = scopedKey(MEALS_KEY, uid)
  const profileKey = scopedKey(PROFILE_KEY, uid)

  const [meals, setMeals] = useState(() => readStorage(mealsKey, []))
  const [profile, setProfile] = useState(() => ({
    ...DEFAULT_PROFILE,
    ...readStorage(profileKey, {}),
    targets: { ...DEFAULT_PROFILE.targets, ...(readStorage(profileKey, {}).targets || {}) },
  }))
  const [pendingScan, setPendingScan] = useState(null)

  // 'local'   → no account signed in, browser storage only
  // 'loading' → reading this account's records from Firestore
  // 'ready'   → Firestore is the source of truth, edits are written through
  // 'error'   → sync failed; the app keeps working from browser storage
  const [sync, setSync] = useState({ status: uid ? 'loading' : 'local', message: '' })

  const syncedMealsRef = useRef(new Map())
  const lastProfileRef = useRef('')

  useEffect(() => {
    writeStorage(mealsKey, meals)
  }, [meals, mealsKey])

  useEffect(() => {
    writeStorage(profileKey, profile)
  }, [profile, profileKey])

  // Pull this account's records once on sign-in. If the account has nothing in
  // Firestore yet, whatever this browser already holds is uploaded instead so
  // the first sign-in on a new browser is not a data loss.
  useEffect(() => {
    if (!uid) {
      setSync({ status: 'local', message: '' })
      return undefined
    }

    let cancelled = false
    setSync({ status: 'loading', message: '' })

    ;(async () => {
      const [cloudMeals, cloudProfile] = await Promise.all([loadCloudMeals(uid), loadCloudProfile(uid)])
      if (cancelled) return

      if (cloudMeals.length > 0) {
        syncedMealsRef.current = new Map(cloudMeals.map((meal) => [meal.id, mealFingerprint(meal)]))
        setMeals(cloudMeals)
      } else {
        const localMeals = readStorage(mealsKey, [])
        if (localMeals.length > 0) {
          await Promise.all(localMeals.map((meal) => pushMealChanges(uid, [meal], new Map())))
            .catch(() => {})
          syncedMealsRef.current = new Map(
            readStorage(mealsKey, []).map((meal) => [meal.id, mealFingerprint(meal)]),
          )
        }
      }

      if (cloudProfile && cloudProfile.targets) {
        setProfile((prev) => ({
          ...prev,
          ...cloudProfile,
          targets: { ...prev.targets, ...(cloudProfile.targets || {}) },
        }))
        lastProfileRef.current = JSON.stringify(cloudProfile)
      }

      if (!cancelled) setSync({ status: 'ready', message: '' })
    })().catch((error) => {
      if (!cancelled) setSync({ status: 'error', message: cloudErrorMessage(error) })
    })

    return () => {
      cancelled = true
    }
    // Meals and profile are read from storage on purpose: this effect runs once
    // per account, and re-running it would overwrite newer edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid])

  // Write meal changes through to Firestore, debounced so rapid edits (portion
  // sliders, item removal) collapse into one request per meal.
  useEffect(() => {
    if (!uid || sync.status !== 'ready') return undefined
    const timer = setTimeout(() => {
      pushMealChanges(uid, meals, syncedMealsRef.current).catch((error) => {
        setSync({ status: 'error', message: cloudErrorMessage(error) })
      })
    }, 700)
    return () => clearTimeout(timer)
  }, [meals, uid, sync.status])

  // Profile writes are debounced separately; only a real change is sent.
  useEffect(() => {
    if (!uid || sync.status !== 'ready') return undefined
    const serialised = JSON.stringify(profile)
    if (serialised === lastProfileRef.current) return undefined
    const timer = setTimeout(() => {
      saveCloudProfile(uid, profile)
        .then(() => {
          lastProfileRef.current = serialised
        })
        .catch((error) => {
          setSync({ status: 'error', message: cloudErrorMessage(error) })
        })
    }, 700)
    return () => clearTimeout(timer)
  }, [profile, uid, sync.status])

  const retrySync = useCallback(async () => {
    if (!uid) return
    setSync({ status: 'loading', message: '' })
    try {
      const [cloudMeals, cloudProfile] = await Promise.all([loadCloudMeals(uid), loadCloudProfile(uid)])
      if (cloudProfile && cloudProfile.targets) {
        setProfile((prev) => ({
          ...prev,
          ...cloudProfile,
          targets: { ...prev.targets, ...(cloudProfile.targets || {}) },
        }))
      }
      if (cloudMeals.length > 0) {
        syncedMealsRef.current = new Map(cloudMeals.map((meal) => [meal.id, mealFingerprint(meal)]))
        setMeals(cloudMeals)
      }
      setSync({ status: 'ready', message: '' })
    } catch (error) {
      setSync({ status: 'error', message: cloudErrorMessage(error) })
    }
  }, [uid])

  const addMeal = useCallback((meal) => {
    const record = { ...meal, id: newId(), createdAt: meal.createdAt || new Date().toISOString() }
    record.dateKey = meal.dateKey || dateKey(new Date(record.createdAt))
    setMeals((prev) => [record, ...prev])
    return record
  }, [])

  const updateMeal = useCallback((id, patch) => {
    setMeals((prev) => prev.map((meal) => (meal.id === id ? { ...meal, ...patch } : meal)))
  }, [])

  const deleteMeal = useCallback((id) => {
    setMeals((prev) => prev.filter((meal) => meal.id !== id))
  }, [])

  const updateProfile = useCallback((patch) => {
    setProfile((prev) => ({ ...prev, ...patch, targets: { ...prev.targets, ...(patch.targets || {}) } }))
  }, [])

  const loadSampleData = useCallback(() => {
    setMeals((prev) => [...prev.filter((m) => !m.isSample), ...sampleMeals()])
  }, [])

  const clearSampleData = useCallback(() => {
    setMeals((prev) => prev.filter((m) => !m.isSample))
  }, [])

  const clearAllData = useCallback(() => {
    setMeals([])
    setProfile(DEFAULT_PROFILE)
  }, [])

  const mealsByDay = useMemo(() => {
    const map = new Map()
    for (const meal of meals) {
      const list = map.get(meal.dateKey) || []
      list.push(meal)
      map.set(meal.dateKey, list)
    }
    for (const list of map.values()) {
      list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    }
    return map
  }, [meals])

  const today = dateKey()
  const todayMeals = useMemo(() => mealsByDay.get(today) || [], [mealsByDay, today])
  const todayTotals = useMemo(
    () => sumNutrition(todayMeals.flatMap((m) => m.items || [])),
    [todayMeals],
  )
  const hasSampleData = meals.some((m) => m.isSample)

  const value = {
    meals,
    profile,
    pendingScan,
    setPendingScan,
    addMeal,
    updateMeal,
    deleteMeal,
    updateProfile,
    loadSampleData,
    clearSampleData,
    clearAllData,
    mealsByDay,
    todayMeals,
    todayTotals,
    hasSampleData,
    sync,
    retrySync,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
