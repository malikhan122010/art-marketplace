# CLAUDE.md — working rules for this project

Premium Pakistani art & handmade marketplace. The master plan is **docs/BLUEPRINT.md** — read it before any work, and keep it updated when decisions change.

@AGENTS.md

## Environment notes
- Windows + PowerShell. Node/npm/git may need PATH refreshed in the shell: `$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")`. Use `npm.cmd` / `npx.cmd`.
- Next.js 16.4 with `cacheComponents` on. Check `node_modules/next/dist/docs/` before using unfamiliar APIs (e.g. `priority` → `preload`/`fetchPriority` on images).
- Dev server config: `.claude/launch.json` ("web", port 3000). Phone on same Wi-Fi: http://192.168.18.107:3000 (`allowedDevOrigins` in next.config.ts).
- GitHub: private repo https://github.com/malikhan122010/art-marketplace (branch `main`). `gh` CLI is at `C:\Program Files\GitHub CLI\gh.exe`.
- Supabase: project ref `ikdpnkixszzurcojblwk`, region Mumbai. URL + publishable key in `.env.local` (git-ignored; template in `.env.example`). Clients: `lib/supabase/client.ts` (browser), `lib/supabase/server.ts` (server). Never put the secret/service_role key or DB password in chat or in `NEXT_PUBLIC_*` vars. Schema in `supabase/migrations/` (Stage 7a: catalogue, profiles, settings, RLS on every table). Apply with `npx.cmd supabase db push --remote` (project is linked; add `--dry-run` first). Public gallery reads use `lib/supabase/public.ts` (no cookies) inside `"use cache"` functions tagged `catalog` / `settings`. Sample rows are `is_sample`; regenerate with `node scripts/generate-sample-seed.ts`, remove with `supabase/snippets/remove-sample-data.sql`. The `lib/data/sample-*.ts` files now only feed that script.

## Design system (Stage 1)
- Tokens, type scale and paint washes: `app/globals.css`. Textures: `styles/textures.css`. Studio themes (`data-studio="…"`): `styles/studios.css`.
- Living reference: `/styleguide` page. Update it when tokens/components change.

## Motion (Stage 3) — plan in docs/ANIMATION-PLAN.md
- Scroll entrances: `<InView>` / `Reveal` / `Stagger` in `components/motion/Reveal.tsx` set `data-inview` once; all movement is CSS in `styles/motion.css` (`.rv`, `.rv-fade`, `.rv-left`, `.rv-pop`, `.rv-art`, `.rv-stagger`, `.rv-draw`). Hidden "before" states only apply under `html.js` (set by an inline script in app/layout.tsx).
- Page transitions: `TransitionProvider` (root layout) + `TransitionLink` (use instead of next/link for internal links). Two layered sheets + new-page entrance on `#main`. `transition={{ label, variant }}`: variant = studio key (studio colours), "artwork" (ivory mat), or none. Nav links use `transitionFor(item)` from lib/navigation. Links to routes that don't exist yet do a full reload (expected).
- Other motion pieces: `Words` (word-by-word headings, `.rv-words`), `HoverTilt` (card tilt + mat light, mouse only), `Parallax` / `PaintDrops` (GSAP ScrollTrigger scrub, transform only), `HeroStroke` (waits for `introSignal` from lib/intro.ts). Fresh loads fade `#main` in with CSS (`backwards` fill, opacity only, never transform on #main via CSS).
- Homepage opening: `components/home/OpeningSequence.tsx` (GSAP). Animate SVG dash offsets with `attr:` (GSAP rounds CSS px). Keep SVG numbers rounded (hydration).
- Reduced motion: check with `prefersReducedMotion()` from `lib/motion.ts`, never `useReducedMotion`. CSS reduced-motion rules are scoped with `:root:not([data-force-motion])`.
- This PC has Windows animation effects OFF. Preview motion locally with `?force-motion` (dev, or a test build made with `NEXT_PUBLIC_MOTION_PREVIEW=1`; launch config "prod-test" on port 3100). Hidden browser panes pause animations: test with the pane visible.

## Studio pages (Stage 4)
- Route: `app/(shop)/category/[slug]/page.tsx` (all six pre-built via generateStaticParams; unknown slug → notFound). Content per studio in `lib/data/sample-content.ts` (headline, intro, notes).
- Category pages now show a slim h1 + BrowseGrid only (D59); `components/studio/StudioHero.tsx` / `StudioSignature.tsx` are no longer used on them (kept for possible reuse). Transition motif: `components/motion/SweepMotif.tsx` (animated by TransitionProvider via .js-sweep-draw/-grow/-pop/-fade).
- Six worlds (D21/D22): paintings, sketches, manga, truck-art, sculpture, crafts. Woodwork is a craft type inside Handmade Crafts (`craft` field + `?craft=` filter); `/category/woodwork` redirects there.
- The dark studio (truck-art) starts below the header so the dark header text stays readable.
- The preview pane throttles frames (~1 fps); motion-preview test builds disable GSAP lag smoothing so timings stay real.

## Browsing & detail pages (Stage 5)
- Artwork page `app/(shop)/artwork/[slug]` (ArtworkViewer: views + portal lightbox zoom; PurchaseActions: bag/buy show a "coming soon" note, wishlist in localStorage). Artists: `/artists`, `/artists/[slug]`.
- Explore `/explore` and category pages use `components/browse/BrowseGrid.tsx` (inside Suspense, reads/writes filters in the URL via `lib/browse.ts`). Search (Stage 7b) runs in the database: `search_artworks` / `search_artists` (migration …_search.sql, weighted full-text + prefix + typo fallback) → `lib/data/search.ts` → `GET /api/search` → `useSearch()` (lib/use-search.ts) in the header SearchPanel and BrowseGrid (ranked slugs passed to `applyFilters`).
- Full-screen layers inside page content (lightbox, filter sheet) must render via createPortal to <body>: animated ancestors (#main, rv reveals) otherwise trap them under the header.

## Sell page (Stage 6)
- `app/(shop)/sell/page.tsx`: 9 sections (D24–D27). Copy in `lib/data/sell-content.ts`; commission rate from `getPlatformSettings()` in `lib/data/settings.ts` (use `formatRate` / `commissionOn`, never type "5%").
- `components/sell/EarningsCalculator.tsx` (client) and `JoinButton.tsx` ("Registration opens soon" note until Stage 7–8). Footer anchors: #how-it-works, #commission, #faq.

## Accounts (Stage 7c)
- Pages: /login, /signup, /forgot-password, /reset-password, /account; locked /dashboard (login) and /admin (admin role, else notFound). Emails and Google land on `app/auth/callback/route.ts`.
- Server: `lib/auth.ts` (getCurrentUser/requireUser/requireAdmin/safeNext), actions in `lib/actions/auth.ts`, Zod rules in `lib/validation/auth.ts` (Pakistani mobile → +923XXXXXXXXX). Personal content sits inside <Suspense> (cookies). `proxy.ts` only refreshes sessions.
- Header login state: `components/layout/AccountLink.tsx` reads the Supabase session cookie via `lib/session-hint.ts` (no Supabase library on public pages; wrapped in <Suspense> because it uses usePathname). `lib/wishlist.ts` imports the Supabase client lazily, only when a session cookie exists. Keep `@/lib/supabase/client` out of components that load on every page.
- Make someone admin: `npx.cmd supabase db query --remote --yes "update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'person@example.com')"` (never from the website).

## Artist dashboard (Stage 8)
- 8a application: /dashboard (status card) and /dashboard/apply (ApplicationForm). Files upload from the browser into private buckets `portfolio` and `verification` under `<user id>/…` (lib/upload.ts resizes photos first). The form sends paths + details to `submitApplication` (lib/actions/artist.ts), which checks files exist and calls the DB function `submit_artist_application` (only ever sets status pending). Private review data lives in `artist_applications` / `artist_verifications` (owner + admin read only).
- New tables start with NO table permissions (default privileges revoked in migration …0700): grant exactly what each table needs.
- PL/pgSQL gotcha: FOREACH/FOR loops overwrite FOUND; save it in a variable right after the lookup.

- 8b/8c: /dashboard/shop (update_my_shop), /dashboard/artworks (+ /new, /[id]) with ArtworkForm (photos → public bucket `artworks`, src stored as `storage:<path>` and turned into a URL by `imageSrc()`), save_my_artwork (D37 big vs small edits), remove_my_artwork.

## Admin panel (Stage 9)
- Tabs under /admin (overview, applications, listings, artists, artworks, settings, activity). Every page wraps its content in `AdminShell` (components/admin/AdminShell.tsx), which calls requireAdmin() before loading anything.
- Admin writes go through database functions that check `private.is_admin()` and log to admin_actions: admin_decide_artist, admin_decide_artwork, admin_update_commission, admin_set_shop_status, admin_set_curation, admin_take_down_artwork. After catalogue changes call `updateTag("catalog")`; after the commission `updateTag("settings")`.

## Shopping (Stage 10)
- 10a bag: kept on the device in localStorage (`lib/bag.ts`, useBag/addToBag), only slugs + quantities. `/bag` (components/shop/BagView.tsx) loads live prices via `loadBag` → getBagLines; groups by artist, shipping once per artist = highest fee (D42), COD per artist part needs every piece COD-able and total ≤ `platform_settings.cod_max_pkr` (D43). Header count: components/layout/BagLink.tsx.
- 10b checkout: `/checkout` (login; components/shop/CheckoutForm.tsx, address prefilled from last checkout) → `placeOrder` (lib/actions/order.ts, Zod in lib/validation/order.ts) → DB `place_order` (re-checks prices/stock/COD, one order per artist, numbers `UGyymm-00001`, commission snapshot; online holds stock 30 min). `/checkout/[id]` = test payment box (`TestPayment` → `test_pay`) or confirmation. Tables: checkouts, orders, order_items, order_events (buyer/artist/admin read only; writes only via functions). Reads in lib/data/orders.ts.
- 10c orders: buyer `/account/orders` (+ `/[id]`, BuyerOrderActions: cancel before dispatch, "I received it"); artist `/dashboard/orders` (tabs New / To dispatch / On the way / Done, ArtistOrderCard: confirm, dispatch with courier + tracking, delivered, decline with reason, refused COD). DB: `buyer_cancel_order`, `buyer_confirm_received`, `artist_order_action`; `tidy_orders()` (run before order lists) applies D46 (unconfirmed 3 days → cancelled) and D47 (dispatched 14 days → delivered). Refunds are only recorded (`refunded_at`) while payments are pretend. Shared bits: components/shop/OrderBits.tsx.
- 10d commission: `commission_statements` (one per artist per month of delivered COD orders, due the 10th, D49) built by `private.build_statements()` and late rules by `private.enforce_overdue()` (30 days → `artist_profiles.cod_blocked`, 60 → shop suspended with `paused_for_commission`; both lift automatically), both run inside `tidy_orders`. Artist `/dashboard/earnings` (StatementCard → `artist_submit_commission`); admin `/admin/commission` (StatementsReview → `admin_decide_commission`: settled / not_found / waived / extend). Settings: `admin_update_cod_limit`, `admin_update_payment_details` (table `payment_details`, Easypaisa + payment link, artists/admins only). place_order and the catalogue treat `cod_blocked` artists as online-only. System log rows have admin_id null ("Automatic"). Code: lib/data/commission.ts, lib/actions/commission.ts.

## Customer journey (Stage 11)
- 11a wishlist: `lib/wishlist.ts` (useWishlist/toggleWishlist). Device copy in localStorage `wishlist` (artwork ids) + `wishlist-owner`; when logged in, table `wishlist_items` is the real list (first login on a device merges the device list in; logout clears the device copy). Page `/wishlist` (WishlistView + `loadWishlist` action). Account tabs: `components/account/AccountNav.tsx` (Overview, Orders, Wishlist, Addresses). Saved addresses: table `saved_addresses` (max 10, one default), `/account/addresses` (AddressBook, lib/actions/address.ts, rules in lib/validation/address.ts); checkout prefills the default and offers the others plus "Save this address".
- 11b reviews: the Stage 7a `reviews` table was extended (artist_id, order_id, photo_path, status, hidden_reason, artist_reply…; `user_id` = buyer, `author_name` = "Ayesha K.", `text` = body). Writes only via `submit_review` (delivered order, own piece, own photo in public bucket `review-photos` under `<uid>/reviews/`), `reply_to_review` (once), `admin_set_review_visibility`. Visitors get column-limited reads (no user_id/order_id) through a separate anon policy — anon can't run private.is_order_artist, so never put it in an anon policy. Public reviews come through the cached catalogue (`updateTag("catalog")` after changes). Buyer form on `/account/orders/[id]` (ReviewForm), artist `/dashboard/reviews`, admin `/admin/reviews` (ReviewCards).
- 11c custom requests: tables `custom_requests` (status requested → quoted → accepted → in_progress → ready → ordered → completed / declined / cancelled; deposit_status none/paid/refunded/kept) and `custom_updates` (conversation + photos). Private bucket `custom-files` (`<uid>/custom/…`), readable via `private.can_see_custom_file` by the buyer, artist and admins; pages use signed links. Functions: create_custom_request, artist_quote_custom (deposit 30–50%), artist_decline_custom, test_pay_custom_deposit, artist_custom_progress (start / ready with photo), post_custom_message, cancel_custom_request (buyer: refund before start, kept after; artist: always refund), custom_place_order (turns the balance into a NORMAL checkout + order with `custom_request_id` and `deposit_pkr`, then `/checkout/[id]`). Trigger `orders_custom_follow` moves the request when that order is delivered / cancelled (back to ready) / refused. Pages: `/custom`, `/custom/new?artist=`, `/account/requests(/[id])`, `/dashboard/requests(/[id])`; components in components/custom/.
- 11d problem reports (D10): table `order_issues` (one per order; status open → disputed / return_requested → returning → refunded, or rejected / withdrawn) + `issue_events`. Private bucket `issue-photos` (`<uid>/issues/…`, `private.can_see_issue_file`). Functions: report_order_issue (delivered, within 3 days, 1–4 own photos), artist_respond_issue (agree / disagree with reason), admin_decide_issue (refund / reject, note required), buyer_issue_action (returned with courier+tracking / withdraw), confirm_issue_return (artist or admin → order.refunded_at). build_statements skips refunded orders and orders with an open report. UI: IssueReportForm + IssuePanel (components/issues/) on `/account/orders/[id]`, "Problems to handle" on `/dashboard/orders`, admin `/admin/problems` (badge = disputed).

## Going live safely (Stage 12)
- 12a phone codes (D6): `request_phone_code` / `verify_phone_code` (codes hashed in `private.phone_codes`, 10 min, 5 tries, 1/min per number, 5/hour per person, 10/day per number). Wrong code returns 'wrong'/'locked' instead of raising (a raise would undo the try counter). Confirmed numbers in `verified_phones` (once per number). `platform_settings.sms_mode` = 'test' returns the code to show on screen; 'live' never returns it (SMS sender to be connected at launch, server-side only). place_order / custom_place_order refuse COD (OR006) for an unconfirmed number. UI: components/shop/PhoneVerify.tsx in CheckoutForm and the custom PayRest; lib/actions/phone.ts, lib/data/phones.ts.

## The owner
- A beginner in coding. Explain what you did and why in plain language; define jargon the first time.
- Build in stages (BLUEPRINT §10). Finish, test and show one stage before starting the next.
- **Never make major design or business decisions alone.** Propose options with a recommendation and wait for approval. Record answers in BLUEPRINT §11.

## Stack (fixed)
Next.js (App Router) · React · TypeScript · Tailwind CSS v4 · Framer Motion · GSAP + ScrollTrigger · SVG/Canvas · Supabase (Postgres, Auth, Storage, RLS) · Vercel.
No separate Express backend — use Server Components, Server Actions, and Route Handlers (webhooks only).

## Non-negotiable design rules
- Artwork is the hero: large, **never cropped** (`object-fit: contain`, real aspect ratio from stored width/height).
- No generic e-commerce templates, cheap cards, tiny images, clutter, or text over artwork.
- Featured/trending/recent rows: 3 large works side by side on desktop.
- Listing pages (Explore, categories) get the search/filter/sort bar and the mobile 1/2-per-row toggle described in BLUEPRINT §4b (Stage 5).
- The gallery is colourful (paint-mixing gradients, textures) but **never overly colourful**: use a different colour combination per section, and alternate colourful sections with calm off-white/neutral ones. Artwork always sits on a neutral mat and keeps its true colours. Text readability is non-negotiable. It must feel like a premium art gallery, not a standard shop.
- Fonts: Fraunces (headings) + Manrope (body/UI/prices). Artwork pages tint surroundings from the artwork's palette (`washFromPalette`).
- Each category has its own studio theme (colour variables + texture + signature transition).
- Animations: purposeful, ~3 per category page, navigation 400–700ms, animate only transform/opacity, never cover artwork, always respect `prefers-reduced-motion`.

## Code conventions
- Money: integer PKR, formatted `Rs 10,000` via `lib/money.ts`.
- Data access only through `lib/data/*` so mock data can be swapped for Supabase without touching pages.
- Commission rate and COD rules come from `platform_settings`, never hard-coded.
- Every table has RLS enabled; database changes go in `supabase/migrations/`.
- Validate all form input on the server (Zod).
- 12b COD refusals (D53): trigger `orders_record_cod_refusal` makes a `cod_refusals` row when an artist marks a COD order refused; admin `/admin/cod` (RefusalsReview) uses `admin_review_refusal` (confirm / dismiss with note) and `admin_reset_cod_phone` (confirmed → cleared). 3 confirmed on a number → `private.cod_phone_blocked` → place_order / custom_place_order refuse COD (OR007); checkout greys out COD for the user's blocked confirmed numbers (`my_cod_blocked_phones`).
- 12c payments slot (D5): `platform_settings.payment_mode` test/live (test_pay + test_pay_custom_deposit refuse in live). Both settle through private.settle_checkout / private.settle_custom_deposit. Real confirmations: `/api/payments/webhook/[provider]` → provider.readMessage (signature) → `createServiceClient()` (lib/supabase/service.ts, needs server-only SUPABASE_SECRET_KEY) → `confirm_online_payment` (service_role only; exact amount, once per provider ref in `payments`). Providers live in lib/payments/ (only "test" now). Owner checklist: docs/GO-LIVE-PAYMENTS.md.

## Launch prep (Stage 13)

- 13a legal & help pages (D54): `components/legal/LegalPage.tsx` (sections + table of contents, "Draft" notice while `site.legal.draft`). Pages: /help/shipping, /help/cash-on-delivery, /help/returns, /help/custom-orders, /contact, /about (#authenticity), /terms, /privacy, /seller-agreement. Name and contact details live only in `lib/site.ts` (placeholders, D55/D57); commission rate and COD limit come from getPlatformSettings. Keep these pages in step with the real rules when rules change.
- 13b search engines: `site.url` (NEXT_PUBLIC_SITE_URL) is metadataBase; `site.allowIndexing` (NEXT_PUBLIC_ALLOW_INDEXING=1, set only at launch) — until then the root layout sends noindex and app/robots.ts disallows everything. app/sitemap.ts lists public pages, categories, artworks, artists. Share cards: app/opengraph-image.tsx (default) and app/(shop)/artwork/[slug]/opengraph-image.tsx (whole artwork on its mat; Satori needs single text nodes or display:flex, and data URIs for /public files). Structured data via components/seo/JsonLd.tsx (Product on artwork pages, WebSite + Organization on home). Artwork / artist / category pages set canonical URLs.
- 13c accessibility: text on paper backgrounds needs at least `text-ink/60` (4.5:1); large display text (24px+) at least `/50`; never fade text twice (e.g. a `/90` span inside a `/70` line). Icons, separators and placeholders may stay lighter. Explore has a hidden h2 above the h3 cards. Re-check with axe-core (devDependency): copy node_modules/axe-core/axe.min.js to public/ temporarily, rebuild, run `axe.run()` in the browser with html.js removed, then delete the file. next.config images: AVIF then WebP.
- Partial Prefetching is on: a page that reads `params` at the top (outside <Suspense>) must export `instant = false` (category, artwork and artist pages do), or its background refresh fails with a 500 / white screen. Check new dynamic pages with `next dev` (the "URL data outside of Suspense" warning).
- Phones: no backdrop blur on the sticky header / mobile filter bar / story cards, and textures use normal blending under 768px (styles/textures.css) — both are costly to redraw while scrolling on phones.
- Commits are authored as malikhan122010 (GitHub noreply email, set in this repo's git config) so Vercel accepts automatic deployments.
