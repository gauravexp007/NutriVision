import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BarChart3, Flame, Target, TrendingUp, UtensilsCrossed } from 'lucide-react'
import { MacroBar } from '../components/NutritionPanel.jsx'
import { Badge, Button, Card, EmptyState, SectionHeading } from '../components/ui.jsx'
import { MACROS, macroDistribution, sumNutrition } from '../lib/nutrition.js'
import { cx, lastNDays, parseDateKey, pct } from '../lib/utils.js'
import { useApp } from '../store/AppContext.jsx'

const RANGES = [
  { key: 7, label: '7 days' },
  { key: 30, label: '30 days' },
  { key: 90, label: '90 days' },
]

function ChartFrame({ title, subtitle, children, action }) {
  return (
    <Card className="p-5">
      <SectionHeading title={title} subtitle={subtitle} action={action} />
      <div className="mt-4 h-[260px] w-full">{children}</div>
    </Card>
  )
}

function TooltipBox({ active, payload, label, suffix = '' }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 shadow-lift">
      <p className="text-[11px] font-bold text-ink">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} className="mt-0.5 text-[11px]" style={{ color: entry.color }}>
          {entry.name}: <span className="font-bold">{Math.round(entry.value)}{suffix}</span>
        </p>
      ))}
    </div>
  )
}

export default function Analytics() {
  const { meals, mealsByDay, profile, todayTotals } = useApp()
  const [range, setRange] = useState(7)
  const days = useMemo(() => lastNDays(range), [range])

  const daily = useMemo(
    () =>
      days.map((key) => {
        const dayMeals = mealsByDay.get(key) || []
        const totals = sumNutrition(dayMeals.flatMap((m) => m.items))
        return {
          key,
          label: parseDateKey(key).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
          short: parseDateKey(key).toLocaleDateString(undefined, { weekday: 'short' }),
          ...totals,
          meals: dayMeals.length,
        }
      }),
    [days, mealsByDay],
  )

  const periodMeals = useMemo(
    () => meals.filter((m) => days.includes(m.dateKey)),
    [meals, days],
  )
  const periodTotals = useMemo(
    () => sumNutrition(periodMeals.flatMap((m) => m.items)),
    [periodMeals],
  )
  const distribution = macroDistribution(periodTotals)
  const daysLogged = daily.filter((d) => d.meals > 0).length
  const avgKcal = daysLogged ? Math.round(periodTotals.kcal / daysLogged) : 0
  const avgProtein = daysLogged ? Math.round(periodTotals.protein / daysLogged) : 0
  const bestDay = daily.reduce((best, d) => (d.kcal > (best?.kcal || 0) ? d : best), null)

  const macroPie = MACROS.map((macro) => ({
    name: macro.label,
    value: Math.round((periodTotals[macro.key] || 0) * (macro.key === 'protein' || macro.key === 'carbs' ? 4 : 9)),
    color: macro.color,
  })).filter((d) => d.value > 0)

  if (meals.length === 0) {
    return (
      <div className="space-y-5">
        <div>
          <p className="label">Nutrition analytics</p>
          <h1 className="mt-1 text-[26px] font-extrabold leading-tight text-ink sm:text-[30px]">
            Your trends
          </h1>
        </div>
        <Card>
          <EmptyState
            icon={BarChart3}
            title="No data to chart yet"
            description="Charts fill in as soon as you save meals. Log a couple of days and come back to see calorie and macro trends."
            action={
              <Link to="/scan">
                <Button>
                  <UtensilsCrossed size={16} /> Analyze a meal
                </Button>
              </Link>
            }
          />
        </Card>
      </div>
    )
  }

  const stats = [
    { label: 'Average calories', value: avgKcal, unit: 'kcal/day', icon: Flame },
    { label: 'Average protein', value: avgProtein, unit: 'g/day', icon: TrendingUp },
    { label: 'Days logged', value: `${daysLogged}/${range}`, unit: 'days', icon: BarChart3 },
    {
      label: 'Highest day',
      value: bestDay ? bestDay.kcal : 0,
      unit: bestDay ? `kcal · ${bestDay.label}` : 'kcal',
      icon: Target,
    },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label">Nutrition analytics</p>
          <h1 className="mt-1 text-[26px] font-extrabold leading-tight text-ink sm:text-[30px]">
            Your trends
          </h1>
          <p className="mt-1 text-[13.5px] text-muted">
            Calories, macros and consistency across the last {range} days.
          </p>
        </div>
        <div className="inline-flex rounded-xl bg-sand p-1">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={cx(
                'rounded-lg px-3 py-1.5 text-[12px] font-semibold transition',
                range === r.key ? 'bg-white text-forest shadow-sm' : 'text-muted hover:text-ink',
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {stats.map(({ label, value, unit, icon: Icon }) => (
          <Card key={label} className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">{label}</p>
              <Icon size={14} className="text-moss" />
            </div>
            <p
              className="mt-1.5 font-display text-[21px] font-extrabold leading-none text-ink"
              data-count-to={typeof value === 'number' ? value : undefined}
            >
              {value}
            </p>
            <p className="mt-1 text-[10.5px] text-muted">{unit}</p>
          </Card>
        ))}
      </div>

      <ChartFrame
        title="Calories per day"
        subtitle={`Your target is ${profile.targets.kcal} kcal`}
        action={<Badge tone="lime">{Math.round(pct(todayTotals.kcal, profile.targets.kcal))}% today</Badge>}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={daily} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EDE8DB" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: '#6C7671' }}
              axisLine={false}
              tickLine={false}
              interval={range > 14 ? Math.ceil(range / 8) : 0}
            />
            <YAxis tick={{ fontSize: 10, fill: '#6C7671' }} axisLine={false} tickLine={false} />
            <ChartTooltip content={<TooltipBox suffix=" kcal" />} cursor={{ fill: '#F2EEE3' }} />
            <ReferenceLine
              y={profile.targets.kcal}
              stroke="#14532D"
              strokeDasharray="4 4"
              label={{ value: 'target', position: 'insideTopRight', fontSize: 9, fill: '#14532D' }}
            />
            <Bar dataKey="kcal" name="Calories" fill="#3D7A58" radius={[5, 5, 0, 0]} maxBarSize={26} />
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <ChartFrame title="Macro-nutrient mix" subtitle="Grams of protein, carbs and fat per day">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={daily} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EDE8DB" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: '#6C7671' }}
                axisLine={false}
                tickLine={false}
                interval={range > 14 ? Math.ceil(range / 8) : 0}
              />
              <YAxis tick={{ fontSize: 10, fill: '#6C7671' }} axisLine={false} tickLine={false} />
              <ChartTooltip content={<TooltipBox suffix=" g" />} cursor={{ fill: '#F2EEE3' }} />
              <Bar dataKey="protein" name="Protein" stackId="a" fill="#14532D" maxBarSize={26} />
              <Bar dataKey="carbs" name="Carbs" stackId="a" fill="#C9A227" maxBarSize={26} />
              <Bar dataKey="fat" name="Fat" stackId="a" fill="#C4703F" radius={[5, 5, 0, 0]} maxBarSize={26} />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>

        <Card className="p-5">
          <SectionHeading title="Energy split" subtitle={`${range}-day macro distribution`} />
          <div className="relative mt-2 h-[190px]">
            {macroPie.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={macroPie}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {macroPie.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <ChartTooltip content={<TooltipBox suffix=" kcal" />} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-[12px] text-muted">
                No macro data in this range
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-[20px] font-extrabold text-ink">{Math.round(periodTotals.kcal)}</span>
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted">total kcal</span>
            </div>
          </div>
          <div className="mt-2 space-y-2">
            {MACROS.map((macro) => (
              <div key={macro.key} className="flex items-center justify-between text-[11.5px]">
                <span className="flex items-center gap-1.5 font-medium text-muted">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: macro.color }} />
                  {macro.label}
                </span>
                <span className="font-bold text-ink">
                  {Math.round(periodTotals[macro.key] || 0)} g · {distribution[macro.key]}%
                </span>
              </div>
            ))}
          </div>
          <MacroBar totals={periodTotals} className="mt-3" height={8} />
        </Card>
      </div>

      <ChartFrame
        title="Trend line"
        subtitle="Daily calories across the selected range"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={daily} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="kcalFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3D7A58" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#3D7A58" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#EDE8DB" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: '#6C7671' }}
              axisLine={false}
              tickLine={false}
              interval={range > 14 ? Math.ceil(range / 8) : 0}
            />
            <YAxis tick={{ fontSize: 10, fill: '#6C7671' }} axisLine={false} tickLine={false} />
            <ChartTooltip content={<TooltipBox suffix=" kcal" />} />
            <Area
              type="monotone"
              dataKey="kcal"
              name="Calories"
              stroke="#14532D"
              strokeWidth={2}
              fill="url(#kcalFill)"
              dot={{ r: 2.5, fill: '#14532D', strokeWidth: 0 }}
              activeDot={{ r: 4 }}
            />
            <Line type="monotone" dataKey="protein" name="Protein g" stroke="#C9A227" strokeWidth={1.5} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartFrame>

      <p className="text-[11px] leading-relaxed text-muted">
        Charts use only the meals you have saved, and calories come from generic per-100 g reference values
        scaled to your own portion estimates. They are useful for spotting patterns, not for clinical
        measurement.
      </p>
    </div>
  )
}
