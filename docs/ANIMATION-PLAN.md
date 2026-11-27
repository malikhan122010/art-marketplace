# Stage 3 — Animation Plan (v2: richer, slower, more immersive)

Goal: an artistic, premium site with several kinds of motion, each in its own place, never all at once, never at the expense of speed or the artwork.

## What changed in v2 (owner feedback)
More animation moments, longer and smoother entrances, layered page transitions with a real "entering the next room" feel. Small interactions stay quick. Layout, typography, colours and artwork presentation are unchanged.

## Timing scale
| Kind | Duration | Notes |
|---|---|---|
| Page transition (cover → new page → reveal) | ≈1.2s total + load | Two layered paint sheets, then the new page fades, rises and settles from 98.5% scale |
| Section / card entrances | 1.1–1.4s | 40px rise, cards also settle from 97% scale; items 120–160ms apart |
| Headings | words rise one by one, 45ms apart | each word slides up from behind a mask |
| Artwork settling into its mat | 1.4s | starts 220ms after its card |
| Hovers, buttons, nav | 0.25–0.45s | quick and responsive |

## Ground rules (apply everywhere)

| Rule | How we keep it |
|---|---|
| Smooth on budget phones | Only `transform` and `opacity` animate (the two things browsers can animate cheaply). No animated blur or layout. |
| No lag, no slower loading | Scroll entrances use one lightweight browser feature (IntersectionObserver) and plain CSS transitions, not a per-frame scroll listener. GSAP only runs for the opening and page sweeps. Nothing waits on animation to load. |
| Nothing loops | Every animation plays once (or on hover) and then stays still. Nothing pulses, spins or floats forever. |
| Not everything at once | Each section has its own entrance style, items enter one after another (60–120ms apart) and only when they scroll into view. |
| Art stays the focus | Nothing ever passes over a finished artwork. Artwork only fades/settles into place inside its mat. |
| Reduced motion | Visitors who ask their device for less motion get simple fades or instant changes, no movement, no opening, no sweeps. |
| Works without JavaScript | Content is never left hidden if scripts fail: hidden "before" states only apply once scripts are running, and the opening has a safety timeout. |

## 1 · Hero signature: brush → splash → reveal (homepage only)

| Time | What happens |
|---|---|
| 0–0.9s | A saffron brushstroke with bristle streaks paints across the screen |
| 0.6–1.4s | Paint splashes bloom along the stroke (rose, turquoise, indigo, pista, henna) |
| 1.25–2.2s | The splashes open like holes in the paper, revealing the hero beneath |
| 1.4–2.4s | Hero content arrives in order: label → headline → text → buttons, then the three gallery-wall artworks settle one by one |

- **Full version** once per visit; **0.6s short version** if the homepage is reloaded in the same visit; **none** when arriving from another page of the site (the page sweep already played) or with reduced motion.
- **Never blocks**: the header works from the first moment; *Skip*, a click, Escape or scrolling fast-forwards it.

## 2 · Artwork cards
- **Reveal**: as a card scrolls in, the mat appears first, then the artwork settles into it (fade + tiny 3% scale), then the museum label.
- **Hover** (existing, refined): gentle lift and gallery-light brighten; the title gets a growing underline; nothing covers the art.

## 3 · Homepage sections (each enters differently)
| Section | Entrance |
|---|---|
| Section headings | Eyebrow, then title, then text, a beat apart |
| Featured | Cards rise in left → right |
| Categories | Tiles cascade diagonally with a slight settle |
| Trending | Rank numbers slide in just before their cards |
| Artist stories | Artwork eases in from the side, then the quote, then the artist |
| Custom artwork | The three steps appear one by one, each number popping in just before its text |
| Recently added | Cards rise; the "Just listed" label pops in after each card |
| Closing | Headline rises, then a hand-painted underline brushes under "seen." |

## 4 · Page navigation (v2)
Two paint sheets sweep across one after the other (a colour wash, then a paper layer, ≈0.55s), the destination's name settles in the middle, the next page loads underneath, then the sheets lift away (≈0.65s) while the new page **fades in, rises 24px and settles from 98.5% scale**. Pages opened directly (typing the address, refreshing) also enter this way instead of appearing instantly.
- Category links: sheets take that studio's colours and show its name.
- Artwork links: an ivory "mat" sheet with the artwork's title, like stepping up to a piece.
- Stage 4 adds each studio's signature shape (brush, pencil, grain, panel cut, spotlight, truck-art border).

## 2b · Artwork card hover (v2)
On devices with a mouse: the piece tilts very slightly toward the pointer (max 3°) and a soft gallery light follows the pointer across the **mat** (never over the art). "View artwork →" slides into the museum label. Touch devices keep the simple lift.

## 2c · Depth while scrolling (v2)
A few elements move a little slower than the page as you scroll (GSAP ScrollTrigger, transform only): the hero gallery wall and small decorative paint drops in the colourful sections. Off for reduced motion.

## 5 · Buttons & small interactions
- Buttons: soft press-down on click; arrows nudge forward; primary and accent buttons get a colour-fill sweep on hover.
- Navigation links: an underline glides in on hover; the header slides down gently on first load.
- Icons: wishlist heart gives a small pop, other header icons a slight lift.
- Text links: underline grows from left (existing).

## 6 · Category tiles (homepage)
A small, distinctive hover per studio, CSS only:
Paintings: paint dabs fan out · Sketches: a pencil line draws under the name · Woodwork: lamplight warms · Manga: a red accent flash line · Sculpture: spotlight brightens · Truck Art: corner flowers bloom.
