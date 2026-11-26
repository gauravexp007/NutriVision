import { useState } from 'react'
import { Check, Cloud, CloudOff, Database, Loader2, LogOut, Mail, RefreshCw, RotateCcw, Save, Target, Trash2 } from 'lucide-react'
import { Badge, Button, Card, ConfirmDialog, Disclaimer, SectionHeading } from '../components/ui.jsx'
import { NUTRIENTS, PROFILE_DEFAULT_TARGETS, macroDistribution, scaleNutrition } from '../lib/nutrition.js'
import { cx } from '../lib/utils.js'
import { useApp } from '../store/AppContext.jsx'
import { useAuth } from '../store/AuthContext.jsx'

const GOALS = ['Balanced eating', 'Lose fat', 'Maintain weight', 'Build muscle', 'Eat more fibre']

const TARGET_FIELDS = [
  { key: 'kcal', label: 'Calories', unit: 'kcal', hint: 'Total daily energy' },
  { key: 'protein', label: 'Protein', unit: 'g', hint: 'Muscle repair & satiety' },
  { key: 'carbs', label: 'Carbohydrate', unit: 'g', hint: 'Main energy source' },
  { key: 'fat', label: 'Fat', unit: 'g', hint: 'Hormones & absorption' },
  { key: 'fiber', label: 'Fibre', unit: 'g', hint: 'Digestive health' },
  { key: 'sugar', label: 'Sugar (limit)', unit: 'g', hint: 'Upper guide, not a goal' },
]

export default function SettingsPage() {
  const { profile, updateProfile, loadSampleData, clearAllData, meals, hasSampleData, sync, retrySync } =
    useApp()
  const { user, signOutUser } = useAuth()
  const [name, setName] = useState(profile.name)
  const [goal, setGoal] = useState(profile.goal)
  const [units, setUnits] = useState(profile.units)
  const [targets, setTargets] = useState({ ...profile.targets })
  const [saved, setSaved] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)

  const estimatedEnergy = targets.protein * 4 + targets.carbs * 4 + targets.fat * 9
  const macroPercents = macroDistribution({
    protein: targets.protein,
    carbs: targets.carbs,
    fat: targets.fat,
  })

  const setTarget = (key, raw) => {
    const next = Number(raw)
    setTargets((prev) => ({ ...prev, [key]: Number.isFinite(next) && next >= 0 ? next : 0 }))
    setSaved(false)
  }

  const save = () => {
    updateProfile({
      name: name.trim(),
      goal,
      units,
      targets: TARGET_FIELDS.reduce((acc, field) => {
        acc[field.key] = Number(targets[field.key]) || 0
        return acc
      }, {}),
      targetsCustomised: true,
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2200)
  }

  const resetTargets = () => {
    setTargets({ ...PROFILE_DEFAULT_TARGETS })
    setConfirmReset(false)
  }

  const sample = scaleNutrition({ kcal: 52, protein: 0.3, carbs: 13.8, fat: 0.2, fiber: 2.4, sugar: 10.4 }, 150)

  return (
    <div className="space-y-5">
      <div>
        <p className="label">Profile &amp; settings</p>
        <h1 className="mt-1 text-[26px] font-extrabold leading-tight text-ink sm:text-[30px]">
          Your goals, your numbers
        </h1>
        <p className="mt-1 max-w-2xl text-[13.5px] text-muted">
          NutriVision does not assume universal dietary requirements. Set the targets you actually want to
          track and everything else recalculates against them.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr] lg:items-start">
        <div className="space-y-5">
          <Card className="p-5">
            <SectionHeading title="Profile" subtitle="Saved to your Firebase account" />
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-name" className="label mb-1.5 block">
                  Display name
                </label>
                <input
                  id="profile-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    setSaved(false)
                  }}
                  placeholder="Your name"
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="profile-goal" className="label mb-1.5 block">
                  Primary goal
                </label>
                <select
                  id="profile-goal"
                  value={goal}
                  onChange={(e) => {
                    setGoal(e.target.value)
                    setSaved(false)
                  }}
                  className="field"
                >
                  {GOALS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4">
              <span className="label mb-1.5 block">Preferred units</span>
              <div className="inline-flex rounded-xl bg-sand p-1">
                {[
                  { key: 'g', label: 'Grams (g)' },
                  { key: 'oz', label: 'Ounces (oz)' },
                ].map((option) => (
                  <button
                    key={option.key}
                    onClick={() => {
                      setUnits(option.key)
                      setSaved(false)
                    }}
                    className={cx(
                      'rounded-lg px-3 py-1.5 text-[12px] font-semibold transition',
                      units === option.key ? 'bg-white text-forest shadow-sm' : 'text-muted hover:text-ink',
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-muted">
                Units change labels and inputs only. Nutrition is always calculated from grams.
              </p>
            </div>
          </Card>

          <Card className="p-5">
            <SectionHeading
              title="Daily nutrition targets"
              subtitle="Everything on the dashboard measures against these"
              action={
                <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)}>
                  <RotateCcw size={13} /> Defaults
                </Button>
              }
            />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {TARGET_FIELDS.map((field) => (
                <div key={field.key}>
                  <label htmlFor={`target-${field.key}`} className="mb-1 block text-[12px] font-semibold text-ink">
                    {field.label}
                  </label>
                  <div className="relative">
                    <input
                      id={`target-${field.key}`}
                      type="number"
                      min={0}
                      step={field.key === 'kcal' ? 50 : 5}
                      value={targets[field.key]}
                      onChange={(e) => setTarget(field.key, e.target.value)}
                      className="field pr-14"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-muted">
                      {field.unit}
                    </span>
                  </div>
                  <p className="mt-1 text-[10.5px] text-muted">{field.hint}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl bg-sand/60 p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[11.5px] font-bold text-ink">
                  Macros add up to {Math.round(estimatedEnergy)} kcal
                </p>
                <Badge tone={Math.abs(estimatedEnergy - targets.kcal) < 120 ? 'lime' : 'clay'}>
                  {Math.abs(estimatedEnergy - targets.kcal) < 120 ? 'consistent' : 'review'}
                </Badge>
              </div>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                Protein {macroPercents.protein}% · Carbs {macroPercents.carbs}% · Fat {macroPercents.fat}% of
                energy. A gap with your calorie target is fine, but a large one usually means one number needs
                adjusting.
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button onClick={save} disabled={saved}>
                {saved ? <Check size={16} /> : <Save size={16} />}
                {saved ? 'Saved' : 'Save changes'}
              </Button>
              {saved ? <span className="text-[11.5px] font-semibold text-moss">Targets updated.</span> : null}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <SectionHeading title="Account" subtitle="Signed in with Firebase" />
            <div className="mt-3 flex items-center gap-3 rounded-xl bg-sand/60 px-3 py-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[12px] font-bold text-forest ring-1 ring-line">
                {(user?.displayName || user?.email || 'U').trim().charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-bold text-ink">
                  {user?.displayName || 'NutriVision member'}
                </p>
                <p className="flex items-center gap-1 truncate text-[11px] text-muted">
                  <Mail size={11} /> {user?.email || 'No email'}
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-limeSoft/60 px-3 py-2.5">
              {sync.status === 'ready' ? (
                <Cloud size={14} className="mt-0.5 shrink-0 text-forest" />
              ) : sync.status === 'error' ? (
                <CloudOff size={14} className="mt-0.5 shrink-0 text-clay" />
              ) : (
                <Loader2 size={14} className="mt-0.5 shrink-0 animate-spin text-forest" />
              )}
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold text-forest">
                  {sync.status === 'ready'
                    ? 'Synced to Firebase'
                    : sync.status === 'loading'
                      ? 'Loading your records…'
                      : sync.status === 'error'
                        ? 'Saved on this device only'
                        : 'Saved on this device'}
                </p>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-forest/90">
                  {sync.status === 'ready'
                    ? 'Meals, portions and targets are stored in Firestore under your account, so they follow you to any device you sign in on.'
                    : sync.status === 'error'
                      ? sync.message
                      : 'Meals and targets are stored in Firestore under your account, so they follow you to any device you sign in on.'}
                </p>
                {sync.status === 'error' ? (
                  <button
                    onClick={retrySync}
                    className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-bold text-forest underline decoration-forest/30 underline-offset-2"
                  >
                    <RefreshCw size={10} /> Try again
                  </button>
                ) : null}
              </div>
            </div>
            <Button variant="secondary" size="sm" className="mt-3 w-full justify-start" onClick={signOutUser}>
              <LogOut size={14} /> Sign out
            </Button>
          </Card>

          <Card className="p-5">
            <SectionHeading title="Your targets at a glance" />
            <ul className="mt-3 space-y-2.5">
              {NUTRIENTS.map((nutrient) => (
                <li key={nutrient.key} className="flex items-center justify-between border-b border-line/60 pb-2">
                  <span className="flex items-center gap-2 text-[12px] font-semibold text-ink">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: nutrient.color }} />
                    {nutrient.label}
                  </span>
                  <span className="text-[12px] font-bold tabular-nums text-muted">
                    {targets[nutrient.key]} {nutrient.key === 'kcal' ? 'kcal' : 'g'}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-limeSoft/60 px-3 py-2.5">
              <Target size={14} className="mt-0.5 shrink-0 text-forest" />
              <p className="text-[10.5px] leading-relaxed text-forest">
                These are your own settings. NutriVision does not calculate clinical requirements — speak to a
                qualified professional for personalised dietary advice.
              </p>
            </div>
          </Card>

          <Card className="p-5">
            <SectionHeading title="Nutrition reference" subtitle="How a portion becomes a number" />
            <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
              Each food stores values per 100 g. NutriVision multiplies those by{' '}
              <span className="font-semibold text-ink">your portion weight</span>. Example: 150 g of apple ≈{' '}
              <span className="font-semibold text-ink">{sample.kcal} kcal</span>, {sample.carbs} g carbs,{' '}
              {sample.fiber} g fibre.
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Values are generic reference figures, not a measurement of your exact dish.
            </p>
          </Card>

          <Card className="p-5">
            <SectionHeading
              title="Your data"
              subtitle={`${meals.length} ${meals.length === 1 ? 'meal' : 'meals'} saved${
                sync.status === 'ready' ? ' in Firebase' : ' on this device'
              }`}
            />
            <div className="mt-3 space-y-2">
              <Button variant="secondary" size="sm" className="w-full justify-start" onClick={loadSampleData}>
                <Database size={14} /> Load sample meals (demo data)
              </Button>
              {hasSampleData ? (
                <p className="text-[10.5px] text-muted">
                  Sample meals are labelled <strong>Sample</strong> and can be removed from the dashboard.
                </p>
              ) : null}
              <Button variant="danger" size="sm" className="w-full justify-start" onClick={() => setConfirmClear(true)}>
                <Trash2 size={14} /> Delete all meals &amp; reset profile
              </Button>
            </div>
            <p className="mt-3 text-[10.5px] leading-relaxed text-muted">
              Meal data and targets sync to your Firebase account and are cached in this browser for offline
              use. Meal photos stay in this browser only — they are never uploaded, so a meal opened on
              another device shows its nutrition without the picture.
            </p>
          </Card>

          <Disclaimer compact />
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset targets to defaults?"
        message="Your calorie and macro targets will return to the default reference values. Saved meals are not affected."
        confirmLabel="Reset targets"
        onCancel={() => setConfirmReset(false)}
        onConfirm={resetTargets}
      />

      <ConfirmDialog
        open={confirmClear}
        title="Delete everything?"
        message="All saved meals, photos and your profile settings will be permanently removed from this device. This cannot be undone."
        confirmLabel="Delete all data"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          clearAllData()
          setName('')
          setGoal('Balanced eating')
          setUnits('g')
          setTargets({ ...PROFILE_DEFAULT_TARGETS })
          setConfirmClear(false)
        }}
      />
    </div>
  )
}
