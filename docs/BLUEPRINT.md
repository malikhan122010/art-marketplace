# Project Blueprint — Pakistani Art & Handmade Marketplace

> Status: **v1.8 — Stages 1–4 approved; Stage 5 (artwork pages, artists, Explore, search, filters, sorting, mobile layout toggle) built and waiting for your review.**
> Brand name: **TBD** (we call it "the Marketplace" until you choose).
> Decisions marked **🟡 DECISION** need your answer before the stage that depends on them.

This document is the master plan. Every stage we build will follow it, and we will update it whenever a decision changes. Plain-language explanations are in *italics*.

---

## 1. What we are building (in one paragraph)

A premium online gallery-marketplace where verified Pakistani artists sell original art and handmade work. Customers browse a site that feels like walking through a gallery: each category has its own "studio" look, artwork is always shown large and uncropped, and animations are short and purposeful. Artists sell directly (they are the seller, they ship); the platform connects them with buyers, supports Cash on Delivery, and records a configurable commission (proposed 5%).

---

## 2. Technology and architecture

| Layer | Choice | *What it does, simply* |
|---|---|---|
| Framework | **Next.js** (App Router, latest stable) | *Builds the pages, handles URLs, and runs our server code. No separate backend needed.* |
| Language | **TypeScript** | *JavaScript with "spell-check" for data — catches mistakes before the site runs.* |
| UI | **React** | *Lets us build the site from reusable blocks (components).* |
| Styling | **Tailwind CSS v4** + CSS variables | *Styling written next to the component. CSS variables let each category swap its whole colour palette at once.* |
| UI animation | **Framer Motion** | *Hover effects, staggered entrances, image gallery transitions.* |
| Scroll & timeline animation | **GSAP + ScrollTrigger** | *Scroll-linked reveals and the homepage opening sequence. GSAP is now free, including its plugins.* |
| Brush/paint effects | **SVG masks + Canvas** | *Draws the brush stroke and paint splash that reveal the gallery.* |
| Database, login, image storage | **Supabase** (Postgres + Auth + Storage) | *One service for our data, user accounts and uploaded photos.* |
| Hosting | **Vercel** | *Puts the site online; every change can get its own preview link.* |

### How server work happens (no Express)
- **Server Components** read data directly from Supabase when a page loads (fast, good for SEO).
- **Server Actions** handle form submissions: register, upload artwork, place order, approve artist.
- **Route Handlers** (`app/api/...`) only where an outside service needs a URL to call — e.g. payment-gateway webhooks, courier callbacks.
- **Row Level Security (RLS)** in Supabase is our safety net: even if a bug slips through, the database itself refuses to show an artist another artist's orders.

### Folder structure (planned)

```
app/
  (shop)/                    ← customer-facing pages, share the main header/footer
    page.tsx                 ← Homepage
    explore/                 ← all artwork, filters, search
    category/[slug]/         ← category "studio" pages
    artwork/[slug]/          ← artwork detail page
    artists/ , artists/[slug]/
    cart/ , checkout/ , wishlist/ , account/
  sell/                      ← "Sell Your Artwork" landing page
  (auth)/login, register/
  dashboard/                 ← artist area (shop, artworks, orders, commission)
  admin/                     ← admin area (approvals, listings, settings, ledger)
  api/                       ← webhooks only
components/
  ui/                        ← buttons, inputs, badges (design-system primitives)
  artwork/                   ← ArtworkFrame, ArtworkCard, ArtworkGrid, ImageViewer
  layout/                    ← Header, Footer, MobileNav
  motion/                    ← Reveal, Stagger, TransitionLink, BrushReveal
  studio/                    ← per-category theme decorations
lib/
  supabase/                  ← database clients (browser + server)
  data/                      ← functions that fetch data (one place to change later)
  money.ts, validation/      ← PKR formatting, form validation (Zod)
styles/  tokens + category themes
supabase/ migrations/ (database changes as files), seed.sql
docs/  this blueprint and later decision notes
```

*Why this matters for you: every kind of thing has one obvious home, so when you ask Claude to "change the artwork card", there is exactly one file to change.*

---

## 3. Design system

### 3.1 Principles
1. **Art first.** UI is quiet; artwork is loud. Neutral frames, generous whitespace.
2. **Never crop art.** Images use their true aspect ratio (`object-fit: contain`). We store every image's width and height at upload so the layout reserves the exact space (no jumping).
3. **One gallery, many studios.** The site "shell" (header, footer, typography) is constant; each category swaps palette, texture and motion style through a theme.
4. **Motion serves art.** Nothing moves *over* artwork after it is revealed.

### 3.2 Tokens (starting proposal — to be refined in Stage 1)
- **Colour — gallery shell (D2, decided):** *a colourful world that never overpowers the art.*
  - Selected sections get rich colour: paint-mixing gradients, soft colour transitions, subtle canvas/paper textures. Different sections use different colour combinations — no single palette repeated everywhere.
  - Balanced with calm neutral space so text stays highly readable.
  - **Artwork always sits on a neutral "mat"** (soft ivory, stone or charcoal — chosen per piece) between the art and any colour, so a black-and-white sketch, a realistic portrait or a wooden carving keeps its true colours and never looks tinted.
  - **Decided (D13):** at upload we extract each artwork's main colours and use them to gently tint the section/gradient around it, so the surroundings *complement* the art. Neutral works (sketches, B&W manga) get neutral surroundings automatically. (`lib/color.ts → washFromPalette`)
- **Typography (D11, D12, decided):** Fraunces for display/headings, Manrope for body, prices and interface. Noto Nastaliq Urdu reserved for Urdu later.
- **Type scale:** fluid (grows with screen size), large confident headings, comfortable 16–18px body.
- **Spacing:** 4px base grid; section spacing is generous (96–160px on desktop).
- **Corners & surfaces:** minimal rounding, hairline borders, no heavy drop shadows — "museum label", not "app card".
- **Price format:** `Rs 10,000` (PKR, whole rupees).

### 3.3 Category studio themes — six creative worlds (D21)
Six main categories, each a studio with its own look: **Paintings · Sketches · Manga & Anime · Truck Art · Sculpture & Figures · Handmade Crafts**.
Each theme = colour variables + background texture + one signature transition + its own motion style.

| Studio | Palette | Texture | Signature transition |
|---|---|---|---|
| Paintings (D16) | most vibrant studio: saffron, turquoise, rose, indigo, green & orange washes pooled at the edges, light canvas centre; orange-red accent | brushstrokes + bristle marks + canvas weave (`.texture-paint`) | brushstroke wipe |
| Sketches | black / white / greys | paper grain, graphite | pencil-hatch reveal |
| Manga & Anime | black & white + one hot accent | halftone dots, speed lines | panel-slash cut |
| Sculptures & Figures | warm sandstone, clay & plaster, terracotta accent (D15) | carved-stone mottling + one overhead spotlight and vignette; work shown on a plinth with cast shadow | spotlight fade with depth |
| Truck Art (D16, D21) | **unchanged:** truck-panel blue with cream lettering; vivid red, yellow, turquoise, green & pink details; pink accent | scattered painted flowers, ornamental truck-art border band, corner bouquet (`.texture-truckart`) | truck-art flowers bloom |
| Handmade Crafts (D21, new look) | warm undyed linen / jute, terracotta, one indigo thread accent; muted, no gold | woven linen texture + a stitched (embroidery-style) dashed border | a stitched thread line sews across |
| *(retired)* Woodwork | folded into Handmade Crafts as a craft type (D21); its walnut theme is no longer used | — | — |

### 3.4 Artwork display rules
- Featured / Trending / Recent rows: **3 large artworks side by side on desktop**, 2 on tablet, 1 (swipeable) on mobile.
- Each card: image in a neutral "mat" area sized to the image's real proportions, then title, artist, price beneath (museum-label style). No text on top of art.
- Hover: very subtle lift/light change on the frame, never zooming or covering the art.

---

## 4. Page map

| Page | Route | Key contents |
|---|---|---|
| Home | `/` | opening animation → **featured masterpieces, trending and recently added, one under another (D58)** → **"Six creative worlds" chapter (D22)** → artist stories → custom artwork → closing + footer |
| Explore | `/explore` | all artwork, filters (category, price, city, size, availability, custom-order), sort, search |
| Category studio (the category's shop) | `/category/[slug]` — paintings, sketches, manga, truck-art, sculpture, crafts | themed hero, search + filters + sorting, product grid, collector's notes, next studio. `/category/woodwork` redirects to `/category/crafts?craft=woodwork` |
| Artwork detail | `/artwork/[slug]` | hybrid layout from brief §6 (gallery + zoom left, details/actions right; story, process, related, reviews below) |
| Artists | `/artists`, `/artists/[slug]` | artist directory; artist profile = story, city, works, custom-order info |
| Sell Your Artwork | `/sell` | Stage 6 (D24–D27): hero → benefits → how it works → what we check → commission + earnings calculator → COD for artists → featured artists → FAQ → Become an Artist CTA |
| Cart / Checkout | `/cart`, `/checkout` | COD + (later) online payment, phone confirmation |
| Account | `/account` | orders, wishlist, addresses, custom requests |
| Artist dashboard | `/dashboard/*` | shop profile, artworks, orders, custom requests, commission balance |
| Admin | `/admin/*` | artist approvals, listing review, orders overview, commission ledger, settings, COD-abuse records |
| Legal | `/terms`, `/privacy`, `/artist-agreement`, `/shipping-returns` | required before launch |

---

## 4a. Homepage "Six creative worlds" chapter (D22)

Replaces only the homepage's old six-tile "Step into the studios" grid; every other approved homepage section stays.

- **Chapter opening:** "Six creative worlds", one line of introduction, and a small index of the six names that jumps to each section.
- **Six full-width editorial sections, in this order:** 01 Paintings · 02 Sketches · 03 Manga & Anime · 04 Truck Art · 05 Sculpture & Figures · 06 Handmade Crafts.
- **Each section:** a large artwork shown whole (on its mat, or a plinth for Sculpture) · "0N / 06" · heading · 2–3 sentences on the art form's background and culture · three "you'll find" highlights · an "Explore [Category] →" button.
- **Layout:** image and text swap sides each section; image first on phones; about 80% of a screen tall on desktop.
- **Look:** each section uses its studio theme (§3.3). Colourful sections (Paintings, Truck Art) alternate with calmer ones (Sketches, Sculpture). Truck Art keeps its current design exactly.
- **Motion:** one moment per section as it scrolls in: the studio's signature effect, plus the artwork settling onto its mat.
- **Explore buttons** go straight to that category's shop (`/category/<slug>`) with that studio's page transition; products there open their product pages (`/artwork/<slug>`).

## 4c. Navigation and product changes for the six worlds (D21)

**Top menu (desktop) — updated by D23:** Home · Explore · **Categories ▾** · Artists, plus the search, wishlist, bag and account icons and Sell Your Artwork. The Categories dropdown lists all six worlds (Paintings, Sketches, Manga & Anime, Truck Art, Sculpture & Figures, Handmade Crafts), each with a small thumbnail of its cover piece shown whole, plus "View all artwork". It opens on hover or click and closes with Escape. It replaces the separate category links, so Sculpture is now in the desktop menu too.
**Phone menu:** all six worlds in the main list, plus Home, Explore and Artists.
**Footer "Explore" column:** all six worlds, plus "Woodwork" (opens Handmade Crafts filtered to woodwork).
**Old address:** `/category/woodwork` keeps working and sends visitors to `/category/crafts?craft=woodwork`.

| Sample piece | Was in | Now in |
|---|---|---|
| Peacock of the Grand Trunk Road | Truck Art & Crafts | **Truck Art** |
| Walnut Jharokha Panel | Woodwork | **Handmade Crafts** (craft type: woodwork) |
| Shoreline Resin Tray | Truck Art & Crafts | **Handmade Crafts** (resin) |
| Sky Courier Standee | Truck Art & Crafts | **Handmade Crafts** (paper & cardboard) |
| *New placeholder:* a hand-painted truck-art tea kettle | — | **Truck Art** (so its shop isn't a single piece) |
| *New placeholder:* a Multani blue-pottery vase | — | **Handmade Crafts** (pottery) |
| *New placeholder:* a hand-embroidered cushion panel | — | **Handmade Crafts** (embroidery & textiles) |

All other pieces keep their categories. Sample artists are unchanged (the new placeholders are by existing makers).

## 4b. Browsing: search, filters, sorting, layout (planned — D17, D18)

**Search (Stage 5, real search in Stage 7)**
- The search icon in the header (every page, desktop and mobile) opens a full-width search panel with one box that finds **artworks, artists and categories**, with instant suggestions as you type.
- Results open on the Explore page. Sample data is searched in Stage 5; Stage 7 switches to Supabase full-text search (typo-tolerant, fast).

**Filters & sorting (Stage 5)**
- **Explore / Shop page:** a filter bar directly above the artwork.
  - Filters: category, price range, artist, city, artwork type (original / print / handmade / custom-ready), size, availability, Cash on Delivery, custom orders open.
  - **Craft type** (Handmade Crafts, D21): woodwork, pottery, embroidery & textiles, resin, paper & cardboard. Shown on the Crafts page and on Explore when Crafts is chosen; woodwork stays easy to find ("Woodwork" in search, the footer and the Crafts filter).
  - Sort: newest, price low → high, price high → low, most popular (popular needs real data, Stage 7+).
- **Category studio pages:** the same bar above "on the wall", already set to that studio, so filters never feel like a different system.
- Active filters show as removable chips with "Clear all", plus a live result count.
- Filters live in the web address (e.g. `/explore?category=paintings&max=50000&sort=newest`), so a filtered view can be bookmarked or shared and the back button works.
- **Mobile:** a sticky "Filter & sort" button opens a bottom sheet with the same options and a "Show N works" button.

**Mobile layout toggle (Stage 5) — D18**
- On listing pages (Explore and category pages), phones show a small two-icon toggle next to "Filter & sort":
  - **1 per row (default):** large artwork, full museum label.
  - **2 per row:** smaller cards to see more at once; the label shortens to title, artist and price so it stays readable; artwork still uncropped on its mat.
- The choice is remembered on that device. Desktop keeps the approved 3-across layout.

## 5. Reusable components (core list)

- **Layout:** `Header` (desktop nav + icons: search, wishlist, bag, account; prominent *Sell Your Artwork*), `MobileNav`, `Footer`, `SectionHeading`.
- **Artwork:** `ArtworkFrame` (uncropped image with reserved ratio), `ArtworkCard`, `ArtworkRow` (3-up), `ArtworkGrid`, `ImageViewer` (thumbnails + zoom + fullscreen), `PriceTag`, `AvailabilityBadge`, `AuthenticityNote`.
- **Artist:** `ArtistCard`, `ArtistStory`, `VerifiedBadge`.
- **Motion:** `Reveal`, `Stagger`, `TransitionLink` (plays the studio transition then navigates), `BrushReveal` (homepage), `StudioBackdrop`.
- **Commerce:** `AddToCartButton`, `WishlistButton`, `CartDrawer`, `CheckoutForm`, `OrderStatusTimeline`.
- **Forms/UI:** `Button`, `Input`, `Select`, `Textarea`, `ImageUploader`, `Dialog`, `Toast`, `Tabs`.

---

## 6. Animation plan

**Global rules:** reduced-motion users get instant/fade-only versions everywhere. Navigation transitions 400–700ms. Only `transform` and `opacity` are animated (smooth on phones).

### 6.1 Homepage opening (≈2–2.5s total, never blocks)
1. **Brush (0–0.8s):** an SVG brush stroke paints across the hero.
2. **Splash (0.6–1.4s):** paint blooms outward from the stroke (canvas/SVG blobs).
3. **Reveal (1.2–2.2s):** the paint becomes a mask that opens onto the featured artwork / hero gallery.
- Plays fully **once per visit**; later visits get a 600ms short version.
- A "Skip" control appears immediately; header and scrolling work from the first moment.
- Hero artwork image loads in parallel, so the reveal never waits on an empty frame.

### 6.2 Category transitions (≈550ms)
Clicking a category plays that studio's signature transition as a full-screen overlay (brush wipe, pencil hatch, grain slide, panel slash, spotlight), the new page loads underneath, then the overlay clears. Built with a `TransitionLink` + overlay so it works reliably with Next.js routing.

### 6.3 About three meaningful animations per category page
1. Entry transition (above).
2. Hero signature effect (e.g. pencil lines drawing the heading in Sketches; speed lines behind the title in Manga).
3. Staggered artwork entrance on scroll (art fades/rises in once, then stays still).

### 6.4 Everywhere else
Subtle hover states, image-viewer crossfades, cart drawer slide. Nothing loops forever around artwork.

---

## 7. Database plan (Supabase / Postgres)

*Think of each table as a spreadsheet tab. Money is stored as whole rupees (integers) so there are no rounding errors.*

| Table | Purpose / key fields |
|---|---|
| `profiles` | every user: name, phone, `role` (customer / artist / admin) |
| `artist_profiles` | shop name, slug, city, bio, story, avatar/cover, `verification_status` (pending / approved / rejected / suspended), custom-order settings |
| `categories` | name, slug, theme key, sort order |
| `artworks` | artist, category, title, slug, description, story, `type` (original / print / handmade / custom-sample), price_pkr, dimensions, materials, year, quantity, `status` (draft / pending_review / published / rejected / sold / archived), cod_allowed, custom_available, shipping fee & ships-from city |
| `artwork_images` | artwork, storage path, **width, height**, `kind` (main / detail / process / in-room), sort order, alt text |
| `carts`, `cart_items`, `wishlist_items` | shopping state |
| `checkouts` | one customer checkout (may contain work from several artists) |
| `orders` | **one per artist per checkout** (each artist ships separately): status, payment method, subtotal, shipping, commission rate *snapshot*, tracking number, courier, buyer address & phone, phone_confirmed |
| `order_items` | artwork, price at purchase time, quantity |
| `order_events` | status history (placed → confirmed → dispatched → delivered / refused / cancelled) |
| `commission_ledger` | per completed order: amount owed, rate used, `status` (owed / settled / waived) |
| `settlements` | artist payments of commission: amount, method, reference, verified by admin |
| `custom_requests` | buyer brief, references, budget, deadline, deposit %, deposit paid, status, agreed terms |
| `reviews` | verified-purchase reviews: rating, text, photos |
| `cod_records` | per phone/customer: verified refusals and notes; drives COD restrictions with human review |
| `platform_settings` | commission rate, COD rules, deposit range — **configurable by admin, no code change** |
| `admin_actions` | audit log of approvals, rejections, suspensions |

Images live in Supabase Storage buckets (`artworks`, `avatars`, `custom-references`).

---

## 8. Accounts, roles and permissions

| Role | Can do |
|---|---|
| Visitor | browse, search, add to cart/wishlist (saved in browser) |
| Customer | checkout, track orders, review purchases, request custom work |
| Artist — pending | build shop profile, prepare drafts; nothing is public |
| Artist — approved | publish (each listing still reviewed), manage orders, custom requests, see commission balance |
| Admin | approve/reject artists and listings, manage settings, ledger, COD records, suspensions |

- Login (D28): Supabase Auth with **email + password** and **Continue with Google**. Phone number is collected at sign-up and **verified by SMS code only when it matters**: first Cash on Delivery order (Stage 10) and artist application (Stage 8), so SMS costs only come from real buyers and sellers. SMS provider = D6.
- Google sign-in setup (done 2026-11-28): Google Cloud project "Untitled Gallery", consent screen External in **Testing** (only listed test users can sign in; press "Publish app" before launch), Web OAuth client with redirect URI `https://ikdpnkixszzurcojblwk.supabase.co/auth/v1/callback`; Client ID/secret stored only in Supabase → Authentication → Providers → Google. Supabase URL Configuration: Site URL `http://localhost:3000` plus redirect URLs for localhost:3000/3100 and the phone address (add the real domain at launch).
- First admin set by database command (D31); recorded in `admin_actions`.
- Becoming a seller (D28): customers sign up simply; the artist application (Stage 8) asks for the extra details: shop name, city, art form, portfolio, verified phone, identity check (D7) and payout details.
- Protected areas: `/dashboard` (approved/pending artists), `/admin` (admins) — checked on the server **and** enforced by RLS.
- An artist is also a customer (one account, extra artist profile).

---

## 9. Marketplace flows

**Artist onboarding:** register → create shop profile (CNIC/ID verification method 🟡 DECISION) → admin reviews → approved → upload artwork → each listing reviewed → published.

**COD order (ready-made art):**
1. Customer places order, confirms phone (OTP or call).
2. Artist (or platform) confirms with the buyer before dispatch.
3. Artist packs, books courier, enters tracking number → *dispatched*.
4. Courier collects cash and pays the artist directly.
5. Marked *delivered* → commission entry created as **owed** (e.g. Rs 10,000 → Rs 500 owed).
6. Artist settles owed commission through the agreed process; admin verifies → *settled*.
- *Refused:* artist reports refusal → admin verifies → `cod_records` updated. One refusal ≠ punishment; repeated verified misuse → COD restricted / advance shipping fee required / suspension (admin decides).

**Online payment (at launch, D4):** payment held by gateway → artist dispatches → commission deducted at settlement. Gateway choice 🟡 DECISION.

**Custom artwork:** buyer request → artist quote (price, deadline, deposit 30–50%) → buyer accepts terms → deposit paid → progress updates → final payment/COD for balance → delivery. Cancellation rules shown before acceptance.

---

## 10. Build stages

*We build the look first with sample (mock) data, so you can see and approve the design early. Then we connect the real database. Each stage ends with something you can open in the browser and test.*

| Stage | What gets built | You will be able to… |
|---|---|---|
| **0** | Install tools, approve this blueprint, answer decisions | — |
| **1** ✅ built | Project setup + design system + `/styleguide` page (colours, fonts, buttons, `ArtworkFrame`) | see and approve the visual language |
| **2** ✅ built | Header, mobile nav, footer, homepage sections with sample artwork | scroll the full homepage (no opening animation yet) |
| **3** ✅ approved | Homepage opening (brush → splash → reveal) + transition system | experience the opening and page transitions |
| **4** ✅ approved | Category studio pages (5 themes + others) | walk between studios |
| **5** ✅ approved | Artwork detail page (viewer, zoom), artist profiles, Explore page, **search panel, filters & sorting** on Explore and category pages, **mobile 1/2-per-row toggle** (§4b) | browse, search and filter like a real customer |
| **6** ✅ approved | Sell Your Artwork landing page (D24–D27) | review the artist pitch |
| **7** ✅ built (awaiting review) | Supabase in four steps (D28–D31): **7a** catalogue tables + RLS + sample seed, `lib/data` reads Supabase; **7b** real full-text search; **7c** accounts (email + Google), roles, locked `/dashboard` and `/admin`; **7d** security tests | log in; real data and search |
| **8** ✅ built (awaiting review) | Artist dashboard in five steps (D6, D7, D34, D35): **8a** application (shop details, portfolio, CNIC + selfie check, phone confirmed by call); **8b** shop profile; **8c** artwork upload (up to 6 resized photos, details, draft / submit for review); **8d** basic admin queues to approve artists and listings; **8e** security rules and full-journey test | act as an artist |
| **9** ✅ built (awaiting review) | Admin panel with tabs (D39): overview, artist applications, new listings, artists (pause/restore), artworks (homepage Featured/Trending picks, take down), settings (commission rate), activity log. Orders, COD records and payouts arrive with checkout (Stage 10) | act as admin |
| **10** 🔨 10a + 10b + 10c built (awaiting review) | Shopping in four steps (D8, D40–D45): **10a** bag (kept on the device, grouped by artist, shipping once per artist); **10b** checkout (login, address, COD or test online payment, one order per artist, prices and stock checked by the database); **10c** orders for buyers (track, cancel until dispatched) and artists (confirm, dispatch with tracking, delivered, refused COD); **10d** commission records, monthly settlement and overdue rules | place and fulfil test orders both ways |
| **11** ✅ built (awaiting review) | In four steps (D9, D10, D51, D52): **11a** wishlist saved to the account + account area (orders, wishlist, addresses); **11b** reviews (delivered buyers, stars/text/photo, artist reply, admin hide); **11c** custom requests (brief → artist quote with 30–50% deposit → accept + pay deposit (test) → progress updates → balance online/COD → delivery); **11d** problem reports (damaged / not as described within 3 days, photos, artist response, admin decision, refund) | full customer journey |
| **12** ✅ built (awaiting review) | In three steps (D5, D6, D53): **12a** phone codes: buyers confirm their mobile with a 6-digit code before their first Cash on Delivery order (once per number); test mode shows the code on screen, a real SMS company is plugged in at launch; **12b** COD abuse controls: refused parcels reported by artists are confirmed by the admin per phone number; 3 confirmed refusals → that number can only pay online (admin can reset); **12c** payment go-live readiness: the online-payment step becomes a swappable "provider" (test provider now; Safepay / PayFast later), payment confirmations checked on the server (webhook route + signature check), and a checklist for registering the business and applying | run real payments safely |
| **13** 🔨 13a–13c built (awaiting review); 13d waits for the owner | In four steps (D54–D57): **13a** legal & help pages (refunds & returns, delivery, privacy, terms, seller agreement, contact/FAQ) as plain-language drafts marked for lawyer review; brand name and contact details from one settings file (placeholders); **13b** search engines (page titles, descriptions, share previews, sitemap, robots, structured data for artworks); **13c** accessibility and speed check (keyboard, screen readers, contrast, image sizes, page weight) with fixes; **13d** launch on Vercel — **only when the owner says** (domain, environment settings, Supabase redirect URLs, final checks) | go live |

---

## 11. Open decisions

| # | Decision | Needed by | Status |
|---|---|---|---|
| D1 | Brand name | Stage 1 | **decided:** placeholder name for now, one config value to change later |
| D2 | Gallery shell look | Stage 1 | **decided:** colourful artistic world, balanced with neutral space; art on neutral mats (see §3.2) |
| D3 | Language | Stage 1 | **decided:** English at launch, Urdu-ready structure (all text in one place, RTL-safe layout) |
| D4 | Payments at launch | Stage 10 | **decided:** COD **and** online payment at launch |
| D5 | Online gateway (e.g. Safepay, PayFast, JazzCash, Easypaisa) — **urgent because of D4**: gateways need a registered business and approval can take weeks | start onboarding now; integrate in Stage 10 | **postponed by the owner (Nov 2026):** no business registration for now. Stage 12c builds the provider slot and keeps the test payment; the real provider is connected after registration and approval |
| D6 | Phone verification | Stage 8 | **decided for artists (updated):** the admin may call the number and tick "Phone confirmed", but it is **optional**: Approve works without it, and the dashboard shows whether it was confirmed. **COD buyers (Stage 12):** a 6-digit code before the first Cash on Delivery order, once per phone number; online payments never need it. Built in test mode (code shown on screen); the SMS company is chosen at launch |
| D7 | Artist identity check | Stage 8 | **decided:** CNIC photo (front and back) **plus** a selfie check, either a photo of the artist holding their CNIC or a short (≤10 s) selfie video, like ride-hailing apps use, so the admin can match face to card. Stored in a private bucket only admins can open, never public, deleted 30 days after the decision |
| D8 | Commission settlement | Stage 10 | **decided:** online payments: the commission is kept back automatically. COD: each month the artist sees what they owe and pays by bank transfer / JazzCash / Easypaisa with a reference; the admin checks and marks it settled. Overdue (D44): after 30 days late their pieces stop offering COD; after 60 days the shop is paused until paid; reminders before each step; admin can make exceptions |
| D9 | Custom-order deposit and cancelling | Stage 11 | **decided:** the artist sets the deposit at **30–50%** in each quote; the buyer sees it before accepting and pays it online. Full refund if the buyer cancels before the artist marks the work started; after that the deposit is kept. The balance is paid online or by COD at delivery |
| D10 | Returns / refunds | Stage 11 | **decided:** returns only if the piece arrives **damaged or not as described**; the buyer reports it within **3 days of delivery** with photos; the artist responds, and the admin decides if they disagree; refund once the piece is sent back. No change-of-mind returns |
| D11 | Heading font | Stage 2 | **decided:** Fraunces |
| D12 | Body/interface font | Stage 2 | **decided:** Manrope |
| D13 | Tint each artwork's surroundings from its own colours | Stage 5 | **decided:** yes (extract palette at upload; monochrome art gets neutral surroundings) |
| D14 | Overall colour direction | Stage 2 | **confirmed:** varied colour combinations per section, balanced with calm off-white/neutral space; never overly colourful; art prominent and true to colour; excellent readability; premium gallery, not a shop |
| D15 | Sculpture & Figures identity | Stage 2 | **decided:** sculptor's workshop / exhibition: warm stone, sand & clay tones, overhead studio light with depth, pieces on plinths. Must stay clearly distinct from Sketches (cool grey paper, wall-hung) |
| D16 | Paintings & Truck Art identity | Stage 2 | **decided:** the two most colourful studios, clearly more colourful than Sketches and Sculpture. Paintings = an artist's colourful workspace (layered washes, brushstrokes). Crafts = Pakistani truck art (border bands, florals, vivid colours), polished not cluttered. Decoration stays in backgrounds and edges, never over artwork |
| D17 | Search, filters & sorting | Stage 5 | **decided:** header search (artworks, artists, categories); filter bar + sort on Explore and every category page; mobile "Filter & sort" bottom sheet; filters in the URL (§4b) |
| D18 | Mobile cards per row | Stage 5 | **decided:** toggle on listing pages, 1 per row by default (large images), optional 2 per row with a shortened label; choice remembered (§4b) |
| D19 | Home in navigation | done | **decided:** "Home" link first in desktop and mobile navigation; logo still links home |
| D20 | Truck Art | superseded by D21 | "Handmade Crafts" was briefly renamed "Truck Art & Crafts" |
| D21 | Category structure | Stage 5 follow-up | **decided:** six main categories: Paintings, Sketches, Manga & Anime, Truck Art (own studio + shop, current design kept), Sculpture & Figures, Handmade Crafts (new handcrafted look). Woodwork is no longer a main category: it becomes a craft type inside Handmade Crafts, filterable and searchable |
| D22 | Homepage category chapter | Stage 5 follow-up | **decided:** "Six creative worlds" editorial chapter replaces the six-tile grid (§4a); all other approved homepage sections unchanged |
| D23 | Desktop category menu | Stage 5 follow-up | **decided:** one "Categories" dropdown with all six worlds (thumbnails + "View all artwork") replaces the separate category links in the desktop menu (§4c) |
| D24 | Fees shown on the Sell page | Stage 6 | **decided:** 5% commission per completed sale; no joining, monthly or listing fees; shipping separate (Rs 10,000 → Rs 500 commission, Rs 9,500 to the artist). Rate read from one setting (later `platform_settings`), never hard-coded in the page |
| D25 | "Become an Artist" before accounts exist | Stage 6 | **decided:** shows a "Registration opens soon" note; nothing is collected until Stage 7–8 |
| D26 | Sell page extras | Stage 6 | **decided:** earnings calculator, "What we check" (verification) section, COD explained for artists |
| D27 | Sell page mood | Stage 6 | **decided:** "Artist's atelier": saffron & indigo washes and a brushstroke headline; calm paper sections for the facts (fees, FAQ); colour and calm alternate |
| D28 | Login and verification | Stage 7 | **decided:** email + password and Google sign-in; phone collected at sign-up, SMS-verified at first COD order and artist application; sellers give extra details in the Stage 8 application (§8) |
| D29 | Applying database changes | Stage 7 | **decided:** Supabase CLI; the owner logs in once in their own terminal, migrations live in `supabase/migrations/` |
| D30 | Starting data | Stage 7 | **decided:** load the current sample artists and artworks, flagged `is_sample`, removable with one command before launch |
| D31 | First admin | Stage 7 | **decided:** the owner's own account, given the admin role by a database command; no way to become admin from the website |
| D32 | Security review (7d) | Stage 7 | **done:** Supabase advisor clean except Supabase leaked-password protection (Pro plan only; replaced by our own check, D33); rule helpers moved to a private schema; one RLS policy per table/action; safety headers added (full CSP at Stage 13); no secrets in code or history |
| D33 | Password rules | Stage 7 | **decided:** passwords must be **strong**: 10+ characters with a capital, a small letter, a number and a symbol, not containing the person's name or email, and not in known data leaks (free Have I Been Pwned k-anonymity check on our server: only 5 characters of a SHA-1 hash are sent). Live weak/medium/strong meter on sign-up and new-password forms (`lib/password.ts`, `lib/leaked-password.ts`) |
| D34 | Payout details | Stage 8 | **decided:** not collected in the artist application; asked in Stage 10 when online payments exist |
| D35 | Artwork photos | Stage 8 | **decided:** up to 6 per artwork (main + close-ups / process / in-room), resized in the browser to 2400 px on the long side before upload; real width/height stored so nothing is cropped |
| D36 | Problems in an application | Stage 8 | **decided:** the admin ticks reasons (printed or copied work, unclear or too few photos, unclear CNIC, CNIC doesn't match, unclear selfie, phone unreachable, incomplete details, other + note) and sends it back; the artist sees each reason with a tip, fixes it and re-applies. "Reject permanently" only for clear fakes or fraud (no re-apply). List in `lib/review-reasons.ts` |
| D37 | Editing a live artwork | Stage 8c | **decided:** price, stock, shipping fee, dispatch time, COD, custom versions and framing change instantly; changing photos, title, world/craft, kind, medium, size, year, materials, description or process sends the piece back to review and hides it until the admin approves the new version |
| D38 | Problems in a listing | Stage 8c | **decided:** same as applications: the admin ticks reasons (photos unclear, print listed as original, wrong world, details missing, price issue, not allowed, other + note) and sends it back; the artist fixes and resends. "Not allowed" is final for items that can never be sold here. List in `lib/listing-reasons.ts` |
| D39 | Admin panel rules | Stage 9 | **set (sensible defaults, open to change):** commission adjustable 0–30% with a confirmation, applies to new sales only (each order keeps its rate); pausing a shop needs a reason and hides the shop + all its artworks until restored (nothing deleted); homepage Featured and Trending have 3 positions each, chosen by the admin (giving a position moves the old holder out); taking down a live artwork needs a note, which the artist sees, and they can fix and resend; every admin action is logged |
| D40 | Online payment for now | Stage 10 | **decided:** build the full online-payment flow with a built-in **test payment** screen (no real money); plug in the real gateway (D5) at the same spot once the business account is approved. Cash on Delivery works for real from the start |
| D41 | Accounts at checkout | Stage 10 | **decided:** buyers must log in (email or Google) to check out; the bag works before logging in and is kept |
| D42 | Shipping with several pieces | Stage 10 | **decided:** charged **once per artist** (each artist sends one parcel): the highest shipping fee among that artist's pieces in the order |
| D43 | Cash on Delivery limit | Stage 10 | **decided:** Rs 25,000 per artist's part of an order (what that artist's courier collects); larger orders are paid online. Stored in `platform_settings`, changeable in Admin → Settings |
| D44 | Unpaid commission | Stage 10 | **decided:** reminders; 30+ days late → that artist's pieces stop offering COD; 60+ days → shop paused until paid; admin can make exceptions |
| D45 | Cancelling an order | Stage 10 | **decided:** the buyer can cancel free until the artist marks it dispatched (online payments refunded in full); after dispatch the returns policy applies (Stage 11) |
| D46 | Artist doesn't confirm | Stage 10c | **decided:** an order the artist hasn't confirmed within **3 days** is cancelled automatically; the buyer is told, online payments are refunded and the piece goes back on sale |
| D47 | Marking delivered | Stage 10c | **decided:** the artist (when the courier confirms; for COD when the cash is collected) **or** the buyer ("I received it"); if nobody does, it's marked delivered 14 days after dispatch |
| D48 | Artist declines an order | Stage 10c | **decided:** allowed before dispatch, with a reason shown to the buyer; buyer refunded in full; the admin panel shows how often each artist declines |
| D49 | Commission due date | Stage 10d | **decided:** each month's Cash on Delivery commission (orders delivered that month, Pakistan time) becomes a statement on the 1st and is due by the **10th**; the 30/60-day late rules (D44) count from the due date; the admin can give more time or waive |
| D51 | Reviews | Stage 11 | **decided:** only a buyer whose order was delivered can review that piece (1–5 stars, text, optional photo); shown straight away; the admin can hide abusive reviews; the artist can reply once |
| D52 | Wishlist | Stage 11 | **decided:** works on the device when logged out; after login it merges into the account and follows the person across devices; wishlist page in the account area |
| D53 | Refused COD parcels | Stage 12 | **decided:** the artist reports a refusal, the admin confirms it; after **3 confirmed refusals** a phone number can only pay online; the admin can reset it; one refusal alone never punishes |
| D54 | Legal pages | Stage 13 | **decided:** Claude drafts plain-language pages from the real rules (D9, D10, D45, COD, commission), marked "draft"; a lawyer reviews before real customers |
| D55 | Contact details | Stage 13 | **decided:** placeholders for now, kept in one settings file so they change in one place |
| D56 | Visitor statistics | Stage 13 | **decided:** none for now (no tracking, no cookie banner); may add cookie-free statistics at launch |
| D57 | Brand name | Stage 13 | **decided:** keep "Untitled Gallery" for now, from one setting, changed together with the domain later |
| D58 | Homepage artwork rows | Stage 13 | **decided by the owner:** Featured, Trending and Recently added sit together right after the opening, one under another with tighter spacing (about 80 px between rows instead of separate full sections) |
| D59 | Category pages | Stage 13 | **decided by the owner:** category pages show only a slim title and the artworks with prices (filters and sort included); the large studio introduction, collector's notes and "more work is arriving" box were removed. Studio colours and the "Next studio" link stay |
| D60 | Category divider | Stage 13 | **decided by the owner:** a thin two-colour line (the studio's accent blending into a second studio colour, `--studio-accent-2`) separates the filters from the artworks on category pages |
| D61 | Homepage hero | Stage 13 | **decided by the owner:** hero concept B ("Six Worlds") from /hero-lab replaces the old hero: headline "Discover the makers. Collect their art. Become one.", six studio-coloured panels with a real piece each, floating paint shapes and a 3D panel fan on computers, and paint that follows the mouse behind the content (homepage only, computers only) |
| D62 | Homepage hero layout | Stage 13 | **decided by the owner (replaces D61's panels):** the headline "Discover the makers. Collect their art. Become one." sits big in the middle with both buttons beneath; eight real pieces float around it at three depths (whole, on mats, never under the words), drift gently and follow the mouse on computers, title shows under a piece on hover. Phones: three small pieces above and three below the words, no sideways scrolling. Paint shapes and mouse paint trail kept. Concept C removed from /hero-lab |
| D63 | Homepage hero + rows | Stage 13 | **decided by the owner (replaces D62):** bold headline (no artist count above it); beneath it the six TYPES of art as studio-coloured panels on a 3D ring that turns as you scroll (hero stays on screen while scrolling through it), the piece inside each panel changes to another of that type, each panel opens its category, "Now showing" names the type in front. The "Six creative worlds" section below was removed. Trending (top selling) is a swipe row: two per view on phones, three on computers with arrows, swipe for more |
| D64 | Homepage rows + artist stories | Stage 13 | **decided by the owner:** Featured, Trending and Recently added are all swipe rows (two per view on phones with the price under the title, three on computers with arrows, up to 9 pieces each). Artist stories: every story is the same compact card (no large lead story), three across on wide screens |
| D65 | Homepage "What we do" | Stage 13 | **decided by the owner:** the homepage "Commission a piece made only for you" section is removed; in its place "What we do" lists what the gallery takes care of (checks artists, shows art properly, checkout, safe COD, problem reports, artist dashboard) as numbered steps in the style of the Sell page COD section. The Sell page keeps its commission section and earnings calculator unchanged. Custom requests stay available from artist pages and /custom |
| D66 | Paint on every page + hero sizes | Stage 13 | **decided by the owner:** moving the mouse leaves soft fading paint on every page (computers with a mouse only; off for reduced motion; wiped from artwork every frame so it never sits on a piece; the hero keeps its own paint behind its content). Hero: on phones the description is hidden and the headline is bigger; the six category panels are bigger on every screen size |
| D67 | Shorter hero headline | Stage 13 | **decided by the owner:** the homepage headline is now "Explore handmade art. *Own something original.*" (was "Discover the makers. Collect their art. Become one."), at the same size as before; the small "Original & handmade · from artists across Pakistan" line above it is removed. Local design work can run without Supabase using offline sample mode (`OFFLINE_SAMPLES=1`, `next dev` only) |
| D68 | Floating category ring | Stage 13 | **decided by the owner:** the homepage hero ring (D63) is rebuilt as a floating ring: one real piece per world, whole on its mat with the world's name and count under it (the studio-coloured cards are gone), a huge pale "ART" behind and a soft floor shadow under the front piece. It turns by itself (one world every 4.2 s, front pieces moving left → right) and can be dragged or flung with mouse or finger; a drag never opens a world. Clicking a world goes straight to its category page (no preview panel). The hero is one screen tall: no more scroll-to-turn or pinned section. Front piece largest and straight, side pieces smaller, lower and leaning out ~9°, back pieces lower still. Six dots show which world is in front |
| D69 | Ring clicks + phone grid | Stage 13 | **decided by the owner:** clicking or tapping any world on the hero ring opens it straight away from where it stands (only keyboard focus turns a world to the front); a press or hover stops the ring for 2 s, then it turns again. Explore and category pages start at **two pieces per row on phones**; the 1/2-per-row switch stays, and a visitor's own choice is remembered on their device |
| D70 | No white behind products on the wall view | Stage 13 | **decided by the owner:** on the "See it on your wall" view (`/wall-lab`), pieces show with **no mat, frame border or cream box** behind them: paintings hang straight on the wall, and product photos (pottery, kettles, figures, trays, standees) use a **cut-out copy with the studio backdrop removed** so the object sits directly on the glass cards and the wall. **Sketches keep their paper** (the owner tried them without it; the pencil was too hard to see). The never-cropped rule still holds. Everywhere else on the site keeps the neutral mats. Real seller photos will need their background removed at upload before this works for them |
| D71 | Category pages and Explore are the wall room | Stage 13 | **decided by the owner:** every category page (`/category/[slug]`) and **Explore** now show the "See it on your wall" room instead of a grid (replaces D59's grid layout). A category page opens on its own tab; Explore opens on "All". Switching tabs updates the web address, so it can be shared. **Exception:** searches and filtered links (`/explore?q=…`, the homepage's "View all featured / trending / newest") still show the old results list with search, filters and sorting, so those links keep working. `/wall-lab` now redirects to `/explore`. A piece whose size can't be read hangs at a typical size, and its size shows as "Not listed" |
| D72 | Wall room: pieces shown big, room always complete | Stage 13 | **decided by the owner:** "dont make products smaller they should [be] bigger so it is easy to see", then chose **big piece + full room** over true scale. The room (sofa or console, plants, floor) is drawn small and always fully in view in the lower ~30% of the wall; the piece is drawn on its **own, larger scale** and fills the wall above it (up to 56% of the screen width on computers so a side card shows each way, 88% on phones). So the sofa is no longer true to scale next to the art; the glass bar still gives the real size (e.g. 24 × 30 in). Furniture stretches to stay a little wider than the piece. The "Zoomed out" note was removed. Side cards 200 / 172 / 148 px wide (were 158 / 136 / 118); phone strip cards 100 px (were 76). |
| D50 | How artists pay commission | Stage 10d | **decided:** **Easypaisa** and an **online payment link** (e.g. Lemon Squeezy), set by the admin in Settings and shown only to approved artists; the artist enters the transaction ID and the admin confirms. JazzCash and bank transfer not offered for now. ⚠️ Check Lemon Squeezy's terms and Pakistan payout support before relying on it |
| D73 | Commission size | Stage 13 | **decided by the owner:** the custom request form asks for a proper size: width × height (+ optional depth) in inches or centimetres, with common sizes to tap, or "Not sure" so the artist suggests one. One of the two is required (checked on the server). Stored as one line in size_text, e.g. "24 × 36 in" |
| D74 | Commission 2% | Stage 13 | **decided by the owner:** the commission drops from 5% to **2%** of the piece price (shipping excluded). Orders placed earlier keep their own rate. The rate stays an admin setting (Admin → Settings) |
| D75 | Paid boosts | Stage 13 | **decided by the owner (instead of an OLX-style listings site):** artists can pay to boost a piece: **Rs 500 for 7 days** (admin setting), paid on Easypaisa to the gallery, transaction ID checked and approved by an admin. A boosted piece shows **first in its category and on Explore** (wall room and list), tagged **"Promoted"** under the piece (never on the art). **No limit** on how many run at once. A second boost adds its days on. Orders still go through the website (buyer protection stays). Ended boosts drop off within the hour (catalogue cache) |
| D76 | Photo cut-outs for real artists | Stage 13 | **decided by the owner:** free, on the artist's own device. In the artwork form, objects (everything except paintings and sketches) get an optional **"Remove background"** button for the main photo: a small open-source model (U²-Net u2netp, Apache-2.0, 4.6 MB) runs in the browser with onnxruntime-web (MIT), about 3–4 s per photo; the artist sees the cut-out on a wall colour and chooses to use it, try again or skip. The see-through copy (trimmed to the object) is stored next to the photo and used **only in the wall room**; the original photo stays the main photo everywhere else. Best on plain backdrops; a paid service can replace it later |
| D77 | "More of what you like" in Explore | Stage 13 | **decided by the owner:** Explore (All) shows the kinds of art a visitor is interested in first. Interest is counted **on their own device only** (browser storage, never sent to us): opening a piece +3, wishlist +4, bag +5, opening a category +1; older interest fades. Promoted pieces (D75) stay first. A small "Showing more of what you like · Reset" note appears, and the Privacy page explains it. No tracking or advertising cookies; staying logged in uses only the essential login cookie (400 days, refreshed on each visit) |

### Things to be aware of (not decisions yet)
- **COD commission risk:** with COD, cash goes to the artist, so the platform must collect commission afterwards. A clear rule for overdue balances (D8) protects the business.
- **Image costs:** high-resolution art means large files. We'll pick an image-resizing approach in Stage 7 that fits free/low-cost plans.
- **Legal:** terms, artist agreement and privacy policy should be reviewed by someone qualified in Pakistan before launch.
