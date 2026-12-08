# NutriVision — Design System (Master)

> Generated from the **ui-ux-pro-max** design-system engine (`--design-system --persist -p "NutriVision"`),
> then overridden to match the tokens NutriVision already ships. The engine's stock output proposed a
> flat, emerald-only palette with Fira Code/Fira Sans; that would replace an approved identity, so the
> palette, typography and neumorphic surfaces below are the project's own and only the engine's
> interaction, accessibility and anti-pattern rules were adopted. Overrides are listed explicitly so the
> reasoning survives.

**Category:** Calorie & nutrition counter · **Style:** Neumorphism (soft UI) on a warm cream base
**Stack:** React 18 + Tailwind + Recharts + Lucide, on-device detection, Firebase auth/Firestore

---

## Global rules

### Color (source of truth: `tailwind.config.js`)

| Role | Token | Hex | Notes |
|------|-------|-----|-------|
| Background | `cream` | `#FAF8F2` | Page base; neumorphic surfaces assume it |
| Surface | `sand` | `#F2EEE3` | Secondary fills, insets |
| Card | `white` | `#FFFFFF` | Flat cards |
| Border | `line` | `#E6E1D4` | 1px hairlines |
| Text | `ink` | `#1E2421` | 14.9:1 on cream |
| Muted text | `muted` | `#626C67` | 5.1:1 on cream (was `#6C7671` at 4.43:1) |
| Primary | `forest` | `#14532D` | Actions; cream on forest 8.6:1 |
| Secondary | `moss` | `#3D7A58` | Accents, focus rings; 4.8:1 on cream |
| Highlight | `lime` | `#BEEB7A` | Active dots, primary CTA text on forest; 6.7:1 |
| Soft highlight | `limeSoft` | `#E8F6CF` | Active nav pill |
| Warning / over-limit | `clay` | `#C4703F` | Bars and large numerals only (3.45:1 — not for body text) |

Neumorphic surfaces live in `src/index.css` as `.neu`, `.neu-sm`, `.neu-inset`, `.neu-tile`. They only
read correctly on `cream`/`#F3EEE2`; do not place them on white cards.

### Typography

- Display / headings and big numerals: **Fraunces** (variable serif, optical sizing on), fallback Cormorant Garamond, Georgia, serif (`font-display`, `font-luxe`).
- Body / UI: **Instrument Sans**, fallback Plus Jakarta Sans, Inter, system-ui (`font-sans`).
- Numerals in stats use `tabular-nums`; labels use `text-[11px] uppercase tracking-[0.14em]`.
- Body copy never below 11.5px; primary reading text 13–14px.

### Spacing, radii, elevation

- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32 px (Tailwind 1–8).
- Radii: inputs and small chips `rounded-lg`/`xl`, cards `rounded-2xl`, hero sections `rounded-3xl`.
- Elevation: `shadow-card` (resting card) and `shadow-lift` (modal, hover lift); neumorphic surfaces use
  paired light/dark shadows instead of a single drop shadow. No gradients anywhere.

---

## Component rules (Adopted from ui-ux-pro-max)

- **Buttons** — `.focus-ring` on every interactive control, 150ms `transition-colors`, `disabled:opacity-45`,
  minimum 36px hit area (44px on mobile primary actions).
- **Cards** — hover changes shadow only; no scale/translate that reflows neighbours.
- **Inputs** — `.field` with visible focus ring (`ring-4 ring-moss/10`), placeholder at 60% opacity.
- **Modals** — portalled to `<body>`, backdrop `bg-ink/35`, Escape closes, body scroll locked, internal
  scroll region marked `data-lenis-prevent` so smooth scrolling doesn't swallow the wheel.
- **Motion** — 150–300ms easing for state, 450ms `fade-up` for page entry, all of it disabled under
  `prefers-reduced-motion: reduce`.
- **Icons** — Lucide only (stroke 1.8–2.2). No emoji as UI iconography; the only emoji-like glyphs are the
  food illustrations in the reference table, which represent the food itself.

### Anti-patterns (enforced)

- No emoji as icons; no icon-only button without `aria-label`.
- No clickable element without `cursor: pointer` and a visible focus state.
- No text under 4.5:1 contrast (clay is decorative/large only).
- No layout-shifting hover, no instant state change, no AI-purple gradients.
- No horizontal scroll at 320–375px; no content hidden behind the fixed mobile nav.
- No fabricated nutrition numbers: untracked values are labelled "not tracked", never guessed.

## Scroll behaviour

`lenis` drives page scrolling (`ReactLenis root` in `src/main.jsx`, config: lerp 0.1, anchors, inertia
stop on navigation). Modals stop the instance while open. Reduced-motion users get native 1:1 scrolling
because Lenis honours `prefers-reduced-motion`.

---

## Pre-delivery checklist

- [x] Lucide icons only, no emoji icons
- [x] `cursor-pointer` on every clickable element (global base rule + explicit classes)
- [x] Hover/focus transitions in the 150–300ms range
- [x] Light-mode text contrast ≥ 4.5:1 (muted token darkened)
- [x] Visible focus states for keyboard navigation
- [x] `prefers-reduced-motion` respected for animations, transitions and smooth scroll
- [x] Labels and badges reflow instead of clipping
- [x] Responsive at 375 / 768 / 1024 / 1440
- [x] No content hidden behind the fixed mobile nav / sticky header
- [x] No horizontal scroll on mobile
