# Design system

## Reference
Primary: Tene's own pages. New pages copy the closest existing page and use only existing tokens.

| New page type | Copy from |
|---|---|
| Profile page | `pages/profile/phone-numbers`, `pages/profile/orders` |
| Admin or partner list | `pages/admin/partners` |
| Admin detail | `pages/admin/partner-detail` |
| Admin form | `pages/admin/partner-form` |
| Checkout block | `shared/components/price-summary` |

There are two visual systems. Do not mix them on one page.
- **Store** (`theme.css`): plain Tailwind and `shared/components/ui`. Light only, pill buttons, soft cards.
- **Admin and partner** (`admin.css`, `spartan.css`): Spartan `hlm*` components. Light and dark, squarer controls.

## Color
| Use | Store | Admin |
|---|---|---|
| Page background | `bg-surface-10` | set by the layout |
| Card | `border-hairline border bg-white` | `border-border border bg-card` |
| Primary text | `text-platinum-100` (checkout: `text-ink-80`) | `text-platinum-100` |
| Secondary text | `text-platinum-50` (checkout: `text-ink-50`) | `text-platinum-50` |
| Primary button | `bg-green-60 hover:bg-green-70 text-white` | `hlmBtn` |
| Final checkout action | `bg-dolly-50 hover:bg-dolly-60` | |
| Positive amount | `text-green-80` | `text-green-70` |
| Error | `valencia-50` border, `valencia-70` text | `text-destructive` |
| Notice | `border-cream-30/40 bg-cream-10 text-cream-80` | |

Admin borders use `border-border border`. A semantic token read as a raw variable, like `var(--color-border)`, must also be set in `.admin-dark`.

## Typography
Headings: Mark-Geo 600. Body: NotoSans-Geo.

| Role | Class |
|---|---|
| Store page title | `text-xl font-semibold` |
| Admin page title | `text-xl sm:text-2xl font-semibold tracking-tight` |
| Section title | `text-base font-semibold` |
| Body, labels, buttons | `text-sm` |
| Store meta | `text-xs` |
| Admin table header and meta | `text-[13px]` |

Money, percentages, dates and IBANs use `tabular-nums`.

## Spacing, radius, controls
- Store card: `rounded-xl p-5`, `gap-4` between cards. Checkout panels: `rounded-2xl p-6`.
- Admin card: `rounded-xl`, `px-4 py-4` cells, `gap-5` or `gap-6` between blocks.
- Store buttons `h-11 rounded-full px-5`, inputs `h-11 rounded-xl`. Admin controls keep the `hlm*` heights.
- Store touch targets are at least 44px on mobile.

## Layout
- Container 1280px. Profile sidebar 260px, becomes a card grid below `lg`.
- Admin tables scroll inside `hlmTableContainer` with a `min-w-*`. The page itself never scrolls sideways.

## Motion
Hover changes color only (`transition-colors`). Movement is for dialogs, menus and loading states.

## States and copy
- Every data block has loading, error with a retry, and empty states.
- Georgian copy. Store addresses the customer as "შენ" on referral pages, admin uses the polite form.
- No em dashes in new copy. Empty values show `-`.
