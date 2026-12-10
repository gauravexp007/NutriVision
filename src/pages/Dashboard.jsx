import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Camera,
  Flame,
  History,
  ImagePlus,
  Plus,
  ScanLine,
  Target,
  UtensilsCrossed,
} from 'lucide-react'
import MealCard from '../components/MealCard.jsx'
import NutrientAnalysis from '../components/NutrientAnalysis.jsx'
import WebResearchCard from '../components/WebResearchCard.jsx'
import { MacroBar, TargetBars } from '../components/NutritionPanel.jsx'
import { Badge, Button, Card, Disclaimer, EmptyState, Ring, SectionHeading } from '../components/ui.jsx'
import { formatFullDate } from '../lib/utils.js'
import { useApp } from '../store/AppContext.jsx'

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

export default function Dashboard() {
  const { profile, todayMeals, todayTotals, meals, clearSampleData, hasSampleData } = useApp()
  const targets = profile.targets
  const remaining = Math.max(0, Math.round(targets.kcal - todayTotals.kcal))
  const over = todayTotals.kcal > targets.kcal
  const recent = meals.slice(0, 4)
  // The latest scan that was checked against the web, so its published record
  // shows here on the dashboard rather than only on the results page.
  const researchedMeal = meals.find((meal) => meal.research?.foods?.length) || null

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="luxe-eyebrow">{formatFullDate()}</p>
          <h1 className="luxe-title mt-2 text-[30px] text-ink sm:text-[38px]">
            {greeting()}
            {profile.name ? `, ${profile.name}` : ''}.{' '}
            <em>Bon appétit.</em>
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
            {todayMeals.length > 0
              ? `${todayMeals.length} meal${todayMeals.length > 1 ? 's' : ''} logged today — here's where you stand.`
              : 'Scan your first meal to start seeing your nutrition add up.'}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/scan" className="hidden sm:block">
            <Button variant="secondary" size="md">
              <ImagePlus size={16} /> Upload a photo
            </Button>
          </Link>
          <Link to="/scan">
            <Button size="md" magnetic>
              <Camera size={16} /> Scan a meal
            </Button>
          </Link>
        </div>
      </div>

      {hasSampleData ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCEBC0] bg-limeSoft/60 px-4 py-2.5">
          <p className="text-[12px] font-medium text-forest">
            Some meals shown are <strong>sample data</strong> for demonstration, not your records.
          </p>
          <button
            onClick={clearSampleData}
            className="rounded-lg px-2 py-1 text-[11.5px] font-bold text-forest underline decoration-forest/30 underline-offset-2 hover:decoration-forest focus-ring"
          >
            Remove samples
          </button>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="grid h-full sm:grid-cols-[1.15fr_1fr]">
            <div className="flex flex-col justify-center p-6 sm:p-7">
              <Badge tone="lime" className="w-fit">
                <ScanLine size={12} /> Live camera recognition
              </Badge>
              <h2 className="mt-3 text-[23px] font-extrabold leading-tight text-ink sm:text-[26px]">
                Know what&rsquo;s on your plate.
              </h2>
              <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-muted">
                Point your camera at a meal or upload a photo. NutriVision detects the foods, estimates
                each portion and breaks down the nutrition — you stay in control of the numbers.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/scan">
                  <Button size="md">
                    <Camera size={16} /> Start scanning
                  </Button>
                </Link>
                <Link to="/history">
                  <Button variant="secondary" size="md">
                    <History size={16} /> Meal history
                  </Button>
                </Link>
              </div>
              <p className="mt-3 text-[11px] text-muted">
                Detection runs on-device with a pre-trained object detection model.
              </p>
            </div>
            <div className="relative min-h-[200px] overflow-hidden bg-sand">
              <img
                src="/images/hero.jpg"
                alt="A bowl of quinoa salad with avocado on a light table"
                className="absolute inset-0 h-full w-full object-cover will-change-transform"
                data-parallax="4"
                loading="lazy"
              />
              <span className="pointer-events-none absolute inset-3 rounded-xl border border-white/45" />
              <span className="luxe-corner luxe-corner-tl" aria-hidden="true" />
              <span className="luxe-corner luxe-corner-tr" aria-hidden="true" />
              <span className="luxe-corner luxe-corner-bl" aria-hidden="true" />
              <span className="luxe-corner luxe-corner-br" aria-hidden="true" />
              <div className="absolute bottom-3 left-3 rounded-lg bg-cream/90 px-2.5 py-1.5 text-[10.5px] font-semibold text-ink backdrop-blur">
                Portions are estimates — adjust any time
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <SectionHeading
            title="Today's energy"
            action={
              <Link
                to="/settings"
                className="flex items-center gap-1 text-[11.5px] font-bold text-moss hover:text-forest focus-ring rounded"
              >
                <Target size={13} /> Target
              </Link>
            }
          />
          <div className="mt-4 flex flex-col items-center">
            <Ring value={todayTotals.kcal} max={targets.kcal} size={158} stroke={12}>
              <span
                className="font-luxe text-[36px] font-semibold leading-none text-ink"
                data-count-to={Math.round(todayTotals.kcal)}
              >
                {Math.round(todayTotals.kcal)}
              </span>
              <span className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
                of {targets.kcal} kcal
              </span>
            </Ring>
            <div className="mt-4 flex w-full items-center justify-between rounded-xl bg-sand/60 px-3.5 py-2.5">
              <span className="flex items-center gap-1.5 text-[11.5px] font-semibold text-muted">
                <Flame size={13} className={over ? 'text-clay' : 'text-moss'} />
                {over ? 'Over target' : 'Remaining'}
              </span>
              <span className="font-display text-[18px] font-extrabold tabular-nums text-ink">
                {over ? `+${Math.round(todayTotals.kcal - targets.kcal)}` : remaining} kcal
              </span>
            </div>
          </div>
          <MacroBar totals={todayTotals} className="mt-4" />
        </Card>
      </div>

      {researchedMeal ? (
        <WebResearchCard research={researchedMeal.research} mealName={researchedMeal.name} />
      ) : null}

      <NutrientAnalysis />

      <div className="grid gap-5 lg:grid-cols-3 lg:items-start">
        <Card className="p-5 lg:col-span-2">
          <SectionHeading
            title="Today's meals"
            subtitle="Breakfast, lunch, dinner and snacks in order"
            action={
              <Link
                to="/history"
                className="flex items-center gap-1 text-[11.5px] font-bold text-moss hover:text-forest focus-ring rounded"
              >
                View all <ArrowRight size={13} />
              </Link>
            }
          />

          {todayMeals.length === 0 ? (
            <EmptyState
              icon={UtensilsCrossed}
              title="Nothing logged yet today"
              description="Scan a meal with your camera, upload a photo, or add items manually. Your daily totals build up as you log."
              action={
                <Link to="/scan">
                  <Button size="md">
                    <Plus size={16} /> Analyze your first meal
                  </Button>
                </Link>
              }
            />
          ) : (
            <ol className="mt-4 space-y-1">
              {todayMeals.map((meal) => (
                <li key={meal.id} className="relative flex gap-3 pl-1">
                  <div className="flex flex-col items-center pt-4">
                    <span className="h-2 w-2 rounded-full bg-forest ring-4 ring-forest/10" />
                    <span className="mt-1 h-full w-px bg-line" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <MealCard meal={meal} compact action="/history" />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <SectionHeading title="Daily targets" subtitle="Personal targets from your profile" />
            <div className="mt-4">
              <TargetBars totals={todayTotals} targets={targets} units={profile.units === 'oz' ? 'oz' : 'g'} />
            </div>
            {!profile.targetsCustomised ? (
              <Link
                to="/settings"
                className="mt-4 flex items-center justify-between rounded-xl border border-dashed border-line px-3 py-2.5 text-[11.5px] font-semibold text-moss transition hover:border-moss/50 hover:bg-sand/40 focus-ring"
              >
                Using default targets — set your own <ArrowRight size={13} />
              </Link>
            ) : null}
          </Card>

          <Card className="p-5">
            <SectionHeading title="Recent meals" subtitle="Your latest analyses" />
            <div className="mt-3 divide-y divide-line/70">
              {recent.length === 0 ? (
                <p className="py-6 text-center text-[12.5px] text-muted">No meals saved yet.</p>
              ) : (
                recent.map((meal) => <MealCard key={meal.id} meal={meal} compact action="/history" />)
              )}
            </div>
          </Card>
        </div>
      </div>

      <Disclaimer />
    </div>
  )
}
