# DESIGN.md — Chu Dịch Thư Viện (Modern Neo-Oriental / Zen-Tech)

Design system distilled from `_ui_references/awesome-design-md`, `_ui_references/ui-ux-pro-max-skill`, `_ui_references/shadcn-ui`, `_ui_references/magicui`, and `_ui_references/react-bits`.

## 1. Visual Philosophy: Modern Neo-Oriental (Zen-Tech)
- **Editorial Calm over Neon Clutter**: Grounded in warm Xuan rice-paper (`#F8F5EE`) for daylight reading and deep ink obsidian (`#0E1014`) for nighttime contemplation.
- **Tactile Cinnabar & Antique Gold**: Cinnabar crimson (`#B91C1C`) marks traditional seal stamps (`篆書`), active moving lines (Hào Động `○` / `×`), and primary scholarly calls-to-action; Antique Gold (`#C29B56`) frames subtle 1px borders and hexagram accents.
- **No AI-Generated Illustrations**: Every photographic or classical artwork asset in `public/images/demo/` MUST be an authentic Open Museum / Wikimedia Commons / CC0 / Unsplash / Pexels work with documented attribution in `public/images/CREDITS.md`.

## 2. Color Tokens (WCAG AA ≥ 4.5:1 Contrast)

### Light Mode — Tuyên Chỉ (Warm Xuan Paper)
| Role | Hex | Usage |
|---|---|---|
| `--bg` / `--background` | `#F8F5EE` | Primary canvas (warm paper) |
| `--card` | `#FFFFFF` / `#FDFBF7` | Elevated reading & casting panels |
| `--card-soft` | `#F2ECE1` | Subtle insets, classical quote cards |
| `--foreground` | `#1C1917` | Primary charcoal ink body copy (Contrast > 14:1 on `#F8F5EE`) |
| `--muted-foreground` | `#57534E` | Secondary annotations, hints (Contrast > 6.5:1 on `#F8F5EE`) |
| `--cinnabar` | `#B91C1C` | Seal stamps, active moving lines, alert badges |
| `--gold` | `#C29B56` | Accent borders, ritual badges, dark-mode highlights |
| `--gold-soft` | `#8E6C2E` | AA-compliant gold text on light canvas (Contrast ≥ 4.6:1 on `#F8F5EE`) |
| `--border` | `#E4DDD0` | Hairline ink-wash dividers |

### Dark Mode — Huyền Mặc (Obsidian Ink)
| Role | Hex | Usage |
|---|---|---|
| `--bg` / `--background` | `#0E1014` | Primary canvas (deep inkstone) |
| `--card` | `#15181E` | Elevated reading & AI workspace |
| `--card-soft` | `#1D2129` | Quote cards, RAG source pills |
| `--foreground` | `#E7E5E4` | Soft stone-white prose (Contrast > 14:1 on `#0E1014`) |
| `--muted-foreground` | `#A8A29E` | Annotations, line labels (Contrast > 7:1 on `#0E1014`) |
| `--cinnabar` | `#B91C1C` | Seal stamp & moving-line accent |
| `--cinnabar-text` | `#F87171` | High-contrast cinnabar text on dark surfaces |
| `--gold` | `#C29B56` | Primary dark CTA accent & border beam |
| `--gold-soft` | `#DCC086` | AA-compliant gold text on dark canvas |

## 3. Typography & Rhythm
- **Headings**: `'Lora'`, `'Cormorant Garamond'`, serif — literary cadence (`line-height: 1.25–1.35`).
- **Body**: `'Plus Jakarta Sans'`, system sans — crisp Vietnamese diacritic legibility (`font-size: 16px`, `line-height: 1.65`, reading measure `62ch–72ch`).
- **Classical Hanzi**: `'Noto Serif TC'`, serif — balanced traditional CJK glyphs (`Thoán từ`, `Đại Tượng`, `Tứ Thư`).
- **UI Rhythm**: Consistent `8px` spacing grid (`p-5`, `p-6`, `gap-6`, `rounded-2xl`), 1px hairline borders, minimal drop-shadow (`0 8px 28px -12px rgba(28,25,23,0.08)`).

## 4. Accessible Primitives & Motion Budget
- **Base Primitives (`src/components/ui/`)**: Adapted from `shadcn-ui` (`@base-ui/react`):
  - `accordion.tsx`: Expandable `<think>` reasoning trace & classical chapter drawers.
  - `tooltip.tsx`: Contextual hints on hexagram trigrams, moving lines, and Ollama model badges.
  - `skeleton.tsx`: Zero-CLS placeholder shimmer while connecting or waiting for first streamed token.
- **Cherry-Picked GPU Effects (Strict Max 3)**:
  - `BlurFade` (adapted from `magicui`): Transform + opacity entrance via `IntersectionObserver` (`once: true`).
  - `BorderBeam` (adapted from `magicui`): Subtle antique-gold CSS border glow on the active AI Interpretation workspace during streaming.
  - `SplitTextReveal` (adapted from `react-bits`): Lightweight word/line reveal on Hero title using CSS `transform`/`opacity` only.
- **Reduced Motion**: Every animated utility respects `@media (prefers-reduced-motion: reduce)` by snapping straight to its resting state (`transition: none; animation: none`).

## 5. Layout, Streaming & Media Rules
- **AI Streaming Stability**: SSE responses batch token updates via `requestAnimationFrame` (`60fps`), isolate `<think>` blocks inside collapsible `<Accordion>`, and prevent form refresh with `type="button"` + `e.preventDefault()` + `inFlightRef` lock.
- **Media Anti-CLS**: Every `<img>` sets explicit `width` and `height` attributes, `object-cover`, and `loading="lazy"` below the fold (`decoding="async"`).

