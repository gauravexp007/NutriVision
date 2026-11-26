import { useMemo, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { CATEGORIES, searchFoods } from '../data/foods.js'
import { cx } from '../lib/utils.js'
import { Badge, Button, Modal } from './ui.jsx'

export default function FoodSearchDialog({ open, onClose, onSelect, title = 'Add a food item' }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const results = useMemo(() => searchFoods(query, 200), [query])
  const filtered = category === 'All' ? results : results.filter((f) => f.category === category)

  const handleSelect = (food) => {
    onSelect(food)
    setQuery('')
  }

  return (
    <Modal open={open} onClose={onClose} title={title} description="Pick from the nutrition reference table.">
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search foods, e.g. rice, salmon, yoghurt…"
          className="field pl-10"
        />
      </div>

      <div className="mt-3 flex gap-1.5 overflow-x-auto scroll-thin pb-1">
        {['All', ...CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={cx(
              'shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition',
              category === cat ? 'bg-forest text-cream' : 'bg-sand text-muted hover:text-ink',
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      <div data-lenis-prevent className="mt-3 max-h-[46vh] overflow-y-auto scroll-thin">
        {filtered.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-muted">
            No foods match “{query}”. Try a simpler name or add the portion manually later.
          </p>
        ) : (
          <ul className="divide-y divide-line/70">
            {filtered.map((food) => (
              <li key={food.id}>
                <button
                  onClick={() => handleSelect(food)}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition hover:bg-sand/70"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sand text-lg">
                    {food.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold text-ink">{food.name}</span>
                    <span className="block text-[11.5px] text-muted">
                      {food.per100.kcal} kcal · {food.category} · per 100 g
                    </span>
                  </span>
                  <Badge tone="outline">+{food.serving} g</Badge>
                  <Plus size={16} className="text-moss" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
        <p className="text-[11.5px] text-muted">Values are generic references, not this exact dish.</p>
        <Button variant="secondary" size="sm" onClick={onClose}>
          Done
        </Button>
      </div>
    </Modal>
  )
}
