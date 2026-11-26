export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function round(value, digits = 0) {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

export function cx(...parts) {
  return parts.filter(Boolean).join(' ')
}

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

export function dateKey(date = new Date()) {
  const d = new Date(date)
  const month = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

export function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

export function formatDay(key) {
  const today = dateKey()
  const yesterday = dateKey(new Date(Date.now() - 86400000))
  if (key === today) return 'Today'
  if (key === yesterday) return 'Yesterday'
  return parseDateKey(key).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

export function formatFullDate(date = new Date()) {
  return new Date(date).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

export function mealTypeForNow(date = new Date()) {
  const h = new Date(date).getHours()
  if (h < 11) return 'Breakfast'
  if (h < 16) return 'Lunch'
  if (h < 21) return 'Dinner'
  return 'Snacks'
}

export function lastNDays(n) {
  const days = []
  for (let i = n - 1; i >= 0; i--) {
    days.push(dateKey(new Date(Date.now() - i * 86400000)))
  }
  return days
}

export function pct(value, target) {
  if (!target) return 0
  return clamp((value / target) * 100, 0, 999)
}

export function formatGrams(grams, units = 'g') {
  if (units === 'oz') return `${round(grams / 28.3495, 1)} oz`
  return `${Math.round(grams)} g`
}
