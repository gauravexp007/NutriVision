import { ExternalLink, Globe } from 'lucide-react'
import { Badge, Card } from './ui.jsx'

/**
 * The web research behind a meal: which published record matched each food and
 * what it lists as the food's ingredients, with links to the pages read.
 *
 * This is the second half of a scan. The portion and its figures come from the
 * photo reading; this card is the published record the reading was checked
 * against, so both are visible rather than one hiding the other.
 */
export default function WebResearchCard({ research, mealName, className = '' }) {
  if (!research?.foods?.length) return null

  const sources = Array.isArray(research.sources) ? research.sources : []

  return (
    <Card className={`p-5 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="luxe-eyebrow">Web research</p>
          <h2 className="mt-1.5 text-lg font-bold text-ink">What the web says</h2>
          <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-muted">
            {mealName ? `Matched for ${mealName}. ` : ''}
            The published record behind each food in your last photo — its ingredients and its own
            figures, alongside the photo reading.
          </p>
        </div>
        <Badge tone="lime">
          <Globe size={11} /> {research.provider || 'Web record'}
          {sources.length ? ` · ${sources.length} source${sources.length === 1 ? '' : 's'}` : ''}
        </Badge>
      </div>

      <div className="mt-3 divide-y divide-line">
        {research.foods.map((food) => (
          <div key={food.name} className="py-3 first:pt-1 last:pb-1">
            <div className="flex flex-wrap items-baseline gap-2">
              <p className="text-[14px] font-bold text-ink">{food.name}</p>
              {food.url ? (
                <a
                  href={food.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-forest underline decoration-forest/30 underline-offset-2 hover:decoration-forest"
                >
                  {food.title || 'Open the source'} <ExternalLink size={11} />
                </a>
              ) : food.title ? (
                <span className="text-[12px] font-semibold text-muted">{food.title}</span>
              ) : null}
            </div>

            {food.summary ? (
              <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-muted">{food.summary}</p>
            ) : null}

            {food.ingredients?.length ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {food.ingredients.map((name) => (
                  <span key={name} className="rounded-full bg-sand/70 px-2.5 py-1 text-[11.5px] font-semibold text-ink">
                    {name}
                  </span>
                ))}
              </div>
            ) : null}

            {food.sources?.length ? (
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                <span className="font-bold uppercase tracking-[0.14em] text-gilt">Pages read</span>
                {food.sources.map((source) => (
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
        ))}
      </div>

      <p className="mt-3 border-t border-line pt-2.5 text-[10.5px] leading-relaxed text-muted">
        Web pages describe a typical version of each food, not your exact plate. The calories, macros
        and micronutrients you logged come from the photo reading and your portions.
      </p>
    </Card>
  )
}
