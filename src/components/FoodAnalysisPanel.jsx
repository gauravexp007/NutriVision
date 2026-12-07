import { Sparkles, FlaskConical, Globe, ExternalLink } from 'lucide-react'
import { Badge, Card } from './ui.jsx'

/**
 * The AI reading of a photographed plate: what the foods are, what they are
 * made of, and the full nutrient picture including salt, water and the
 * vitamins and minerals. Every number here came back from the analysis of that
 * photo — nothing is filled in locally.
 */

const CONFIDENCE = {
  high: { tone: 'green', label: 'high confidence' },
  medium: { tone: 'outline', label: 'fair confidence' },
  low: { tone: 'danger', label: 'low confidence' },
}

function fmt(value, digits = 1) {
  if (value === null || value === undefined) return null
  return Number(value).toFixed(digits).replace(/\.0+$/, '')
}

/** One figure per tile, skipped entirely when the analysis left it out. */
function macroTiles(food) {
  return [
    { label: 'Energy', value: fmt(food.kcal, 0), unit: 'kcal' },
    { label: 'Protein', value: fmt(food.protein), unit: 'g' },
    { label: 'Carbs', value: fmt(food.carbs), unit: 'g' },
    { label: 'Fat', value: fmt(food.fat), unit: 'g' },
    { label: 'Fibre', value: fmt(food.fiber), unit: 'g' },
    { label: 'Sugar', value: fmt(food.sugar), unit: 'g' },
    { label: 'Salt', value: fmt(food.salt, 2), unit: 'g' },
    { label: 'Sodium', value: fmt(food.sodium, 0), unit: 'mg' },
    { label: 'Water', value: fmt(food.water), unit: 'g' },
  ].filter((tile) => tile.value !== null)
}

function NutrientList({ title, rows }) {
  if (!rows?.length) return null
  return (
    <div>
      <p className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-gilt">{title}</p>
      <ul className="mt-1.5 space-y-1">
        {rows.map((row) => (
          <li key={row.name} className="flex items-baseline gap-2 text-[12px] leading-snug">
            <span className="min-w-0 flex-1 truncate text-ink">{row.name}</span>
            <span className="shrink-0 font-semibold tabular-nums text-ink">
              {fmt(row.amount, row.amount < 10 ? 2 : 0)} {row.unit}
            </span>
            {row.percentDailyValue !== null && row.percentDailyValue !== undefined ? (
              <span className="w-10 shrink-0 text-right text-[10.5px] tabular-nums text-muted">
                {row.percentDailyValue}%
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function FoodAnalysisPanel({ analysis, className = '' }) {
  if (!analysis?.foods?.length) return null

  const totals = analysis.foods.reduce(
    (sum, food) => ({
      kcal: sum.kcal + (food.kcal || 0),
      carbs: sum.carbs + (food.carbs || 0),
      sugar: sum.sugar + (food.sugar || 0),
      salt: sum.salt + (food.salt || 0),
      water: sum.water + (food.water || 0),
    }),
    { kcal: 0, carbs: 0, sugar: 0, salt: 0, water: 0 },
  )

  return (
    <Card className={`p-4 sm:p-5 luxe-card ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-gilt">Photo analysis</p>
          <h3 className="mt-1 font-luxe text-[24px] font-semibold leading-tight text-forest">
            What is on the plate
          </h3>
          <p className="mt-1 max-w-xl text-[11.5px] leading-relaxed text-muted">
            Read from this photo by {analysis.model || 'the vision model'}: ingredients, macros, salt, water,
            vitamins and minerals for the portion it estimated.
            {analysis.web?.status === 'ready'
              ? ` Cross-checked against ${analysis.web.sources?.length || 0} web source${
                  analysis.web.sources?.length === 1 ? '' : 's'
                }${analysis.web.provider ? ` (${analysis.web.provider})` : ''}.`
              : ''}
          </p>
        </div>
        <Badge tone="lime">
          <Sparkles size={11} /> {analysis.foods.length} food{analysis.foods.length === 1 ? '' : 's'} read
        </Badge>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-giltSoft bg-parchment px-3.5 py-3 sm:grid-cols-5">
        {[
          ['Energy', `${Math.round(totals.kcal)} kcal`],
          ['Carbs', `${fmt(totals.carbs)} g`],
          ['Sugar', `${fmt(totals.sugar)} g`],
          ['Salt', `${fmt(totals.salt, 2)} g`],
          ['Water', `${fmt(totals.water)} g`],
        ].map(([label, value]) => (
          <div key={label}>
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted">{label}</p>
            <p className="font-luxe text-[28px] font-semibold leading-none tabular-nums text-forest">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 divide-y divide-line">
        {analysis.foods.map((food, index) => {
          const confidence = CONFIDENCE[food.confidence] || CONFIDENCE.medium
          return (
            <div key={`${food.name}-${index}`} className="py-3.5 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-luxe text-[34px] font-semibold leading-[1.1] text-forest sm:text-[42px]">
                  {food.name}
                  {food.estimatedGrams ? (
                    <span className="ml-2 whitespace-nowrap align-middle text-[17px] font-semibold tracking-normal text-muted">
                      ≈ {food.estimatedGrams} g
                    </span>
                  ) : null}
                </p>
                <Badge tone={confidence.tone}>{confidence.label}</Badge>
              </div>
              {food.description ? (
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{food.description}</p>
              ) : null}
              {food.reference ? (
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                  Composition from {food.reference}
                </p>
              ) : null}

              <div className="mt-2.5 grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-9">
                {macroTiles(food).map((tile) => (
                  <div key={tile.label} className="rounded-lg border border-line bg-white px-2 py-1.5">
                    <p className="truncate text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                      {tile.label}
                    </p>
                    <p className="mt-1 text-[32px] font-bold leading-none tabular-nums text-ink">
                      {tile.value}
                      <span className="ml-1 text-[14px] font-semibold text-muted">{tile.unit}</span>
                    </p>
                  </div>
                ))}
              </div>

              {food.ingredients?.length ? (
                <div className="mt-2.5">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-gilt">Ingredients</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {food.ingredients.map((ingredient) => (
                      <span key={ingredient.name} className="luxe-chip">
                        {ingredient.name}
                        {ingredient.grams !== null && ingredient.grams !== undefined ? (
                          <span>{Math.round(ingredient.grams)} g</span>
                        ) : null}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {food.web && (food.web.match || food.web.ingredients?.length || food.web.nutrients?.length) ? (
                <div className="mt-2.5 rounded-xl border border-giltSoft/70 bg-parchment px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="outline">
                      <Globe size={11} /> Web record
                      {food.web.provider ? ` · ${food.web.provider}` : ''}
                    </Badge>
                    {food.web.match?.url ? (
                      <a
                        href={food.web.match.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1 text-[12.5px] font-bold text-forest underline decoration-forest/30 underline-offset-2 hover:decoration-forest"
                      >
                        {food.web.match.title} <ExternalLink size={11} />
                      </a>
                    ) : food.web.match?.title ? (
                      <span className="text-[12.5px] font-bold text-ink">{food.web.match.title}</span>
                    ) : null}
                  </div>

                  {food.web.match?.summary ? (
                    <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{food.web.match.summary}</p>
                  ) : null}

                  {food.web.ingredients?.length ? (
                    <div className="mt-2">
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-gilt">
                        Also listed on the web
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {food.web.ingredients.map((name) => (
                          <span key={name} className="rounded-full bg-white px-2.5 py-1 text-[11.5px] font-semibold text-ink">
                            {name}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {food.web.nutrients?.length ? (
                    <div className="mt-2">
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-gilt">
                        Web figures · per 100 g
                      </p>
                      <div className="mt-1.5 grid gap-x-4 gap-y-1 sm:grid-cols-2">
                        {food.web.nutrients.map((row) => (
                          <div key={row.name} className="flex items-baseline gap-2 text-[11.5px] leading-snug">
                            <span className="min-w-0 flex-1 truncate text-ink">{row.name}</span>
                            <span className="shrink-0 font-semibold tabular-nums text-ink">
                              {fmt(row.amount, row.amount < 10 ? 2 : 0)} {row.unit}
                            </span>
                            {row.percentDailyValue !== null && row.percentDailyValue !== undefined ? (
                              <span className="w-9 shrink-0 text-right text-[10.5px] tabular-nums text-muted">
                                {row.percentDailyValue}%
                              </span>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {food.web.sources?.length ? (
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                      <span className="font-bold uppercase tracking-[0.14em] text-gilt">Pages read</span>
                      {food.web.sources.map((source) => (
                        <a
                          key={source.url}
                          href={source.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="underline decoration-line underline-offset-2 hover:text-forest hover:decoration-forest/40"
                        >
                          {source.title}
                        </a>
                      ))}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {food.vitamins?.length || food.minerals?.length ? (
                <div className="mt-3 grid gap-3 rounded-xl border border-giltSoft/70 bg-sand/30 px-3 py-2.5 sm:grid-cols-2">
                  <NutrientList title="Vitamins" rows={food.vitamins} />
                  <NutrientList title="Minerals" rows={food.minerals} />
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      {analysis.notes ? (
        <p className="mt-3 flex items-start gap-1.5 border-t border-line pt-2.5 text-[10.5px] leading-relaxed text-muted">
          <FlaskConical size={12} className="mt-0.5 shrink-0 text-gilt" />
          {analysis.notes}
        </p>
      ) : null}
    </Card>
  )
}
