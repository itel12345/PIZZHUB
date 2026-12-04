# PizzHub

Online pizza ordering for Ghana: storefront, cart and checkout (Cash on
Delivery or Paystack), customer accounts, and an admin dashboard.
All prices are in Ghana cedis (GHS).

**Stack:** Next.js 16 (App Router), React 19, Prisma 7 + PostgreSQL, Zod,
Tailwind 4 + CSS Modules. Integrations: Paystack (payments), Resend (email),
Supabase Storage (profile pictures), Cloudinary (product images).

## Getting started

```bash
npm ci
cp .env.example .env        # fill in real values; never commit .env
npx prisma generate
npx prisma migrate deploy   # against YOUR database (use a test DB first)
npm run dev
```

`AGENTS.md` / `CLAUDE.md` note that this Next.js version differs from older
ones: read `node_modules/next/dist/docs/` before changing framework-level code.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js dev server / production build / serve the build |
| `npm run lint` | ESLint |
| `npm test` | Unit + integration tests (`tests/`). Database tests need `TEST_DATABASE_URL` pointing at a **local** database whose name contains `test` or `scratch`; without it they are skipped, not passed |
| `npm run seed` | Seeds sample pizzas (`prisma/seed.ts`) |

## Design system

One visual identity, warm light. All colour lives in `src/app/globals.css`
as CSS variables; component styles read those variables and never hardcode
colours (except white text that sits on photos).

| Token | Value | Use |
|---|---|---|
| `--color-background` | `#F5F0E8` | page canvas |
| `--color-surface` / `--color-elevated` | `#FFFFFF` | cards, panels, inputs |
| `--color-border` | `#E2DCD3` | card and input borders |
| `--color-accent` / `-hover` | `#C83228` / `#A82921` | primary buttons, active links, prices |
| `--color-white` | `#EAE4DA` | secondary buttons |
| `--color-text` / `-secondary` | `#1F1C1A` / `#5E5852` | headings and body / muted text |
| `--color-star` | `#F5C451` | review stars only |

Headings use Playfair Display, UI text uses Inter (both self-hosted through
`@fontsource-variable`, so builds never call Google Fonts). Buttons are
pills, cards are 16px-radius matte panels. There is deliberately **no**
`backdrop-filter`/blur anywhere: full-viewport blur layers made some phones
render black patches while scrolling.

Shared helpers: `src/lib/format.ts` (`formatCedis`, the only place money is
formatted), `src/lib/brand.ts` (brand name), `src/lib/safe-redirect.ts`
(same-site redirect validation).

## Product lifecycle (archive / sold out)

- **Archive** (admin "Delete" is now a soft delete): sets `Pizza.isArchived`,
  removes the pizza from every cart in one transaction, and hides it from the
  menu, detail page, favorites and the admin list. Order rows and analytics
  keep working. The Cloudinary image is kept because order history shows it.
- **Sold Out** (`Pizza.isAvailable = false`): still listed, shown with a badge,
  cannot be added to a cart, and checkout refuses a cart that contains it.
  Enforced on the server (`src/lib/catalog.ts`), not just in the UI.
- Migration: `prisma/migrations/20261127120000_add_pizza_archive_and_availability`
  (additive, defaults make existing rows "not archived, available").

## Account deletion

`DELETE /api/account` needs the password and `confirmation: "DELETE"`. It is
refused (409) while the user has a `PENDING` or `CONFIRMED` order. Otherwise,
in one serializable transaction, it deletes cart/favorites/addresses/
notifications/sessions/tokens, anonymizes the user, and blanks personal details
on past orders (amounts, items, status and Paystack references are kept).
There is no delivered/completed order status in the schema, so a `CONFIRMED`
order blocks deletion until the store cancels it.

## Things to know

- Sign-in lives at `/login` (`?view=signup`, `?redirect=/path`). Google
  sign-in is **not implemented**; the button is shown disabled.
- The Contact page form is intentionally disabled: there is no endpoint that
  receives messages yet. Add `POST /api/contact` (email the store via Resend),
  then enable the form in `src/components/contact/components/ContactForm.tsx`.
- Footer contact details are limited to verified information (location). The
  public settings API does not expose phone/email/hours yet.
- Crimson (`#C81E2B`) on the dark surfaces is about 2.9-3.2:1 contrast, below
  WCAG AA for small text. Prefer it for buttons, badges and large text.
