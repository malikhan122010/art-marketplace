# CLAUDE.md — working rules for this project

Premium Pakistani art & handmade marketplace. The master plan is **docs/BLUEPRINT.md** — read it before any work, and keep it updated when decisions change.

@AGENTS.md

## Environment notes
- Windows + PowerShell. Node/npm/git may need PATH refreshed in the shell: `$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")`. Use `npm.cmd` / `npx.cmd`.
- Next.js 16.4 with `cacheComponents` on. Check `node_modules/next/dist/docs/` before using unfamiliar APIs (e.g. `priority` → `preload`/`fetchPriority` on images).
- Dev server config: `.claude/launch.json` ("web", port 3000).

## Design system (Stage 1)
- Tokens, type scale and paint washes: `app/globals.css`. Textures: `styles/textures.css`. Studio themes (`data-studio="…"`): `styles/studios.css`.
- Living reference: `/styleguide` page. Update it when tokens/components change.
- Scroll reveals use `components/motion/Reveal.tsx`; reduced motion is handled in CSS via `[data-reveal]` (not `useReducedMotion`, which caused hydration mismatches).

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
