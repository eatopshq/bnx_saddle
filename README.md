# Balius & Xanthus Saddlery — website

Custom build for BnX, a family saddle workshop in India. Not Shopify,
not a hosted platform — a Vite/React frontend and a thin Express API.

**Status:** full site built — every route in the IA is live. Product catalog
is **real data** — 44 SKUs, names, and prices scraped directly from
bnxsaddlery.com (saddles across all 6 disciplines, tack sets, saddle pads,
breastplates), with builder's-plate specs following the real per-family
patterns pulled from their product pages. The one exception is Western Bags
(3 SKUs) — no equivalent category exists on the live site, so these stay
mock/placeholder. See [Real catalog](#real-catalog-scraped-from-bnxsaddlerycom)
below. Every form (newsletter, contact, custom order, product registration,
share-a-testimonial) posts to the Express stubs. The cart stays client-side
in `localStorage` — see [Cart persistence](#cart-persistence-a-deliberate-choice)
for why. Real workshop photography (159 shots, self-hosted, pulled from the
client's Drive folder and matched to products by color/style) fills the hero,
discipline cards, and most PDP galleries — see
[Real photography](#real-photography) for what's covered.

**Live:** https://bnx-one.vercel.app

## Deployment (Vercel)

Single Vercel project serving both halves:
- Frontend: static Vite build (`buildCommand`/`outputDirectory` in `vercel.json`).
- API: the same Express app from `server/src/app.js`, wrapped at `api/index.js`
  and exported as a serverless function. `vercel.json` rewrites `/api/*` to
  that function and everything else to `index.html` (client-side routing).

```bash
npx vercel --prod
```

**Known limitation:** the API's in-memory stores (cart, newsletter, form
submissions) don't persist — serverless functions are stateless/ephemeral,
so state can reset between invocations. Fine for this stage; real persistence
needs a DB, which is explicitly future work per the brief ("Mock data first,
real DB later").

## Run it

### Frontend (Vite + React + React Router)

```bash
cd frontend
npm install
npm run dev
```

Opens at `http://localhost:5173`.

### Server (Express)

```bash
cd server
npm install
npm run dev
```

Listens at `http://localhost:4000`. Endpoints: `GET /api/health`,
`GET /api/products`, `GET /api/products/:sku`, `POST /api/cart/items`
(+ `PATCH`/`DELETE`, unused by the frontend — see below), `POST
/api/custom-orders`, `POST /api/contact`, `POST /api/newsletter`, `POST
/api/product-registration`, `POST /api/testimonials`. All data is
in-memory/mock — nothing persists across a server restart yet ("Mock data
first, real DB later").

Run both at once to use the site normally — the frontend's forms call
`http://localhost:4000` directly (`frontend/src/lib/api.js`,
overridable via `VITE_API_BASE`).

## Cart persistence: a deliberate choice

The server has a REST cart (`/api/cart/items`, in-memory per `x-cart-id`),
matching the brief's "thin stubs ... for product catalog, cart, ..." list.
But the frontend cart stays on `localStorage`
(`frontend/src/lib/cartStore.js`), exactly like the approved code export's
own `cart-store.js` — the export never calls a server cart endpoint at all.
Switching the working, persistent-across-reloads localStorage cart to the
in-memory server stub would be a regression (it resets on every server
restart, and there's no auth/session layer to key it off yet). The REST
cart stub is there and ready for when real accounts/sessions/a DB arrive;
until then, localStorage is the more correct behavior, not a shortcut.

## Stack decisions made along the way

A few calls the brief explicitly asked to check before locking in:

- **Framework:** React + Vite + React Router, not vanilla JS multi-page.
  The design export's components are all stateful (cart badge, thumbnail
  selection, scroll-reveal, funnel steps) and repeat across every page, so
  React's component model was the better fit. Confirmed with the client.
- **Accent color — brass, not teal:** the token brief calls
  `--buckstitch-teal` the signature accent for CTAs, active states, and the
  buckstitch divider. The actual code export never uses teal as a UI color
  anywhere — every CTA, hover state, link, and the divider itself are brass
  (`#B08637`). Confirmed with the client to follow the export literally.
  Teal is kept for the two things the export doesn't cover: the quality
  floor's "visible keyboard focus (teal ring)" requirement, and the
  in-stock "Ships now" tag (header mega-menu + product cards).
- **Styling:** plain CSS with the token custom properties
  (`frontend/src/styles/tokens.css`), co-located per-component/per-page
  stylesheets. No Tailwind — the brief left this open and tokens-as-CSS-vars
  keeps files close to the values they use.
- **Policies pages:** the brief's IA lists `/faq`, `/shipping-returns`,
  `/product-registration`, `/privacy`, `/terms` as five separate routes; the
  export renders them as one scrollable page with a sticky anchor-nav
  sidebar. Built as one `Policies.jsx` component mounted at all five paths —
  every route works and lands you in the right section, and the useful
  cross-navigation between policy topics is preserved.

## Project structure

```
frontend/
  public/images/             real product photography (self-hosted, see below)
  src/
    styles/tokens.css        design tokens (color, type, spacing, motion)
    styles/global.css        resets, focus ring, reveal-on-scroll, keyframes
    components/               Header, Footer, BuckstitchDivider, BuildersPlate,
                               BuildJournal, ProductCard, DisciplineCard, etc.
                               — see components/index.js for the full list
    data/products.json        mock catalog — 23 SKUs: BXBR/BXLW/BXRS/BXRP/BXTR/
                               BXSP saddles + BXTS/BXWB/BXBP/BXSD tack
    data/copy.js               fixed site copy (hero, story, testimonials, FAQ, etc.)
    data/driveImages.js        real photo path map — see "Real photography" below
    lib/cartStore.js          localStorage cart (see above)
    lib/api.js                 fetch helpers for the Express stubs
    pages/Home.jsx             home page
    pages/ProductDetail.jsx    PDP — works for any sku in products.json
    pages/Collection.jsx       shared PLP: saddles hub/discipline, tack hub/
                               sets/western-bags, in-stock, popular
    pages/CustomSaddles.jsx    /custom funnel
    pages/OurStory.jsx         /story
    pages/RiddenBy.jsx         /ridden-by
    pages/SaddleCare.jsx       /care
    pages/Contact.jsx          /contact
    pages/Cart.jsx             /cart
    pages/Policies.jsx         /faq /shipping-returns /product-registration
                               /privacy /terms
    pages/ComingSoon.jsx       catch-all for any unmatched route
server/
  src/
    index.js                  Express app, mounts all routes
    routes/                    catalog, cart, customOrder, contact, newsletter,
                               productRegistration, testimonials
    data/products.json        same mock catalog, server-side copy
```

## Build order

1. ✅ Design tokens + component skeleton
2. ✅ Home page (desktop + mobile)
3. ✅ One PDP (`BXBR 4076`) (desktop + mobile)
4. ✅ Stopped for approval, approved
5. ✅ Remaining IA pages built; backend stubs wired to every form (newsletter,
   contact, custom order, product registration, share-a-testimonial). Cart
   intentionally stays on localStorage — see above.

## Real catalog (scraped from bnxsaddlery.com)

`frontend/src/data/products.json` (44 SKUs) is generated from real data
pulled off the live site — SKU codes, product names, and prices from each
category listing page (`/barrel-saddles`, `/ranch-saddles`, `/roper-saddles`,
`/trail-saddles`, `/spectrum`, `/tacksets`, `/in-stock-tacksets`,
`/in-stock-saddlepads`, `/in-stock-breastplates`), plus the exact
"Saddle Specifications" field structure and representative values from a
sample product page per family (BXBR 4076, BXRS 6002, BXRS5001). Remaining
SKUs in a family reuse that family's real spec pattern with SKU-appropriate
color/detail variation, rather than being individually scraped one by one.

Notes on what didn't carry over 1:1:
- **Lightweight** has no distinct SKU family on the live site — it reuses
  two of the Barrel SKUs (`BXBR 4071`, `BXBR 4070`), matching how the real
  site itself cross-lists them under both categories.
- **Western Bags** (`BXWB 01`) has no real equivalent on the live site at
  all — kept as the one remaining mock/placeholder product since removing
  the category outright felt like a bigger call than the request implied.
- Marketing/promotional copy on the category pages was intentionally **not**
  scraped or reproduced — only factual data (SKU, price, spec fields).

## Real photography

The client's Drive folder ("BNX") has actual, edited workshop photography.
159 photos across three shoots — "Photos shared by client" (50, one distinct
saddle per shot, broad color/style variety), "3rd April" (50, one black
roughout saddle shot from every angle), and "8th April" (49, one black
suede/tan-tooled saddle shot from every angle) — were pulled in and are
self-hosted at `frontend/public/images/` (~200KB–1MB each, resized/compressed
from the 1–3MB originals). They're matched to the 44 real catalog products by
visible color/style (e.g. the "3rd April" black-roughout set became `BXBR
4075`'s full gallery; single shots from "Photos shared by client" cover most
individual SKUs). This is style-matching, not a guarantee that a given photo
is literally that exact physical saddle — the Drive folder isn't organized
by SKU, so there's no way to confirm 1:1 without the client's help.
**Note:** Drive blocks cross-origin `<img>`/`fetch` embedding of shared files
even when "anyone with the link" can view them —
direct hotlinking to `drive.google.com` URLs does not work reliably from a
deployed site, confirmed by testing (`naturalWidth: 0` on every hotlinked
`<img>`, `fetch()` fails with a CORS error from any origin other than
Google's own). Downloading and self-hosting was the only reliable path.

Real photos are wired into `frontend/src/data/driveImages.js` (the source
map, still named for where the photos came from) and referenced from:
- Home hero, all 6 "Find your ride" discipline cards, and the featured
  product teaser
- BXBR 4076's PDP gallery (3 of 5 slots — main, angle, and a second saddle
  for the third slot)
- BXBR 4065 and BXSP 9001's product cards (`photoSrc` in `products.json`)

**Still placeholders** (no matching real photos exist in the Drive folder):
build journal filmstrips (need in-progress/workshop-process shots, not
finished-product shots), "Inside the Workshop" grids, testimonial rider
avatars (no people/rider photos in the folder), BXBR 4076's buckstitch-detail
and on-the-horse gallery slots (no true macro or mounted shots), and every
other SKU's product/gallery photos (20 of 23 catalog products). Placeholders
render as a labeled dashed box (`frontend/src/components/ImageSlot.jsx`,
`role="img"` + `aria-label`) until a real `src` is supplied — swap in more
photos from the Drive folder the same way, or shoot the workshop-process /
people photography that doesn't exist yet.

## Quality floor status

- Responsive to 360px — checked on Home, PDP, and a filtered Collection page
- Visible keyboard focus (teal ring) — global `:focus-visible` rule
- `prefers-reduced-motion` respected — Ken Burns, marquee, card flips,
  scroll-reveal all disable under the media query
- Semantic HTML + alt text — image placeholders use `role="img"` +
  `aria-label`; real `<img alt>` once photography lands
- No console errors — verified in dev across every route
#   b n x _ s a d d l e  
 #   b n x _ s a d d l e  
 #   b n x - s a d d l e  
 #   b n x _ s a d d l e  
 #   b n x _ s a d d l e  
 