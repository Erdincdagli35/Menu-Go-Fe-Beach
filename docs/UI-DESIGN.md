# Menu-Go UI direction (2026)

Brand anchor: `src/assets/logo.jpg` (unchanged). Palette sampled from its pixels:
linen ground `#EBE3D8`, wordmark leaf green `#4B5B37`, flower petal `#E0A69B`.

## Tokens (`src/styles.css`, `:root`)
| Role | Token | Hex |
|---|---|---|
| Primary action (logo green) | `--leaf-600` | `#4B5B37` |
| Primary hover / dark | `--leaf-700` / `--leaf-900` | `#3D4B2D` / `#2B3520` |
| Tint | `--leaf-100` | `#E6EBDC` |
| Accent (decorative, logo flower) | `--petal-500` | `#E0A69B` |
| Accent text-safe / tint | `--petal-700` / `--petal-100` | `#9A4A40` / `#F8E6E1` |
| Page / surface / surface-2 | `--bg` / `--surface` / `--surface-2` | `#F4EEE5` / `#FFFDFA` / `#FAF6EF` |
| Lines | `--line` / `--line-strong` | `#E3DACB` / `#C9BCA5` |
| Text / muted | `--ink` / `--ink-muted` | `#232B1C` / `#5C6454` |
| Feedback | ok / warn / error fg+bg | `#2F3D20`/`#E6EBDC`, `#6E4609`/`#F6E9CF`, `#8A2A25`/`#F7DEDA` |

- Type: display serif stack (Iowan Old Style, Palatino, Georgia) echoing the logo wordmark for headings and prices-in-context; system sans for UI and body. No webfont dependency.
- Spacing: 4px base (`--s-1`..`--s-8`). Radii: 8px (controls) and 12px (cards) only. Elevation: one hairline shadow, one overlay shadow.
- Breakpoints (min-width): 600 / 768 / 1024 / 1440. Touch target `--tap: 44px`.
- Components: `.ui-btn` (+ `--secondary`, `--danger`, `--block`), `.segmented`, `.field`/`.control`, `.card`, `.alert` states, `.badge`, `.app-header`/`.brand`, `.page`.
- Principles: one primary action per region, flat surfaces with hairlines instead of gradients/glass, text labels instead of emoji, visible 2px focus ring, `prefers-reduced-motion` honoured.

## Screens
Customer `/menu/beach` (sticky header, scrolling category tabs, product grid 1/2/3 columns, sticky cart column >=1024px, fixed order bar below), admin `/admin/login`, `/admin/orders`, `/admin/product-control`, `/menu/create`, `/menu/edit/:id`.
