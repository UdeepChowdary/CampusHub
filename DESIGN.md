# Design System: CampusHub (Kalvium)

## 1. Visual Theme & Atmosphere
Warm, welcoming, student-first campus editorial — never a developer console or technical showcase. Airy breathing room (Density 4), gentle asymmetric layouts for feature blocks (Variance 6), and calm spring-physics motion (Motion 5). The existing Hero section, *Built for Kalvium* pillar strip, Navbar, and Footer stay anchored as they are; this system governs the redesigned middle sections and future user-facing surfaces.

## 2. Color Palette & Roles
One warm neutral family locked across light and dark mode, with one singular coral accent (saturation < 80%):

**Light Mode:**
- **Canvas Cream** (`#FAF6F0`) — Primary page background
- **Pure Surface** (`#FFFFFF`) — Elevated cards (only when elevation conveys hierarchy)
- **Warm Alt Surface** (`#F5F0E6`) — Soft tinted bands and secondary containers
- **Charcoal Ink** (`#111318`) — Primary text and headlines
- **Muted Slate** (`#5B6572`) — Body copy, secondary descriptions, metadata
- **Whisper Border** (`#E7E2D8`) — Subtle 1px structural borders and hairline dividers

**Dark Mode:**
- **Espresso Charcoal** (`#17140F`) — Primary dark background (no pure `#000000`)
- **Warm Surface** (`#211E18`) — Elevated card surface
- **Warm Alt Dark** (`#2A261F`) — Tinted bands and subtle hover fills
- **Cream Ink** (`#FAF6F0`) — Primary text on dark
- **Muted Sand** (`#A8A196`) — Secondary text and metadata
- **Warm Umber Border** (`#2E2922`) — Structural dividers

**Single Accent (Locked):**
- **Kalvium Coral** (`#D44A32`) — Primary CTAs, active highlights, step numerals, key icons
- **Coral Hover** (`#BA3E28`) — Hover/pressed state
- **Coral Tint** (`#FDF0EC` light / `#291E1B` dark) — Soft subtle icon wells and pills

## 3. Typography Rules
- **Display:** `Caveat` (`font-display`, existing `--font-display` token) — CampusHub's signature voice. Use it in **sentence case** (never all-caps) with generous line-height (`leading-[1.06]`–`leading-[1.08]`) on primary `<h1>` greetings, sign-in welcome headings, and section titles. Keep tabs, buttons, badges, KPIs, and body copy crisp in `Plus Jakarta Sans`.
- **Body:** `Plus Jakarta Sans` (`font-body`, existing `--font-body` token) — Sentence case, relaxed leading (`leading-relaxed`), max `65ch` reading width for paragraphs, Medium (`500`) and SemiBold (`600`) for quiet hierarchy.
- **Mono:** Avoid in marketing and student-facing landing copy. Do not use `//` tags, uppercase monospace kickers, or terminal-style URLs on public landing sections.

## 4. Component Stylings
- **Buttons & Links:** Flat, warm coral fills or clean hairline outlines with soft pill corners. Subtle tactile feedback (`active:scale-[0.98]`), single-line labels, min `44px` tap target height on touch viewports. Zero neon or outer glow shadows.
- **Cards:** Soft rounded corners (`rounded-3xl`), subtle 1px border (`kalvium-border`), background-tinted diffused shadows (`shadow-kalvium`). Used only where hierarchy benefits (live events and asymmetric role bento). Open hairline-divided columns replace cards for calm category lists.
- **Event Preview Cards:** Reuse `EventCard` (`src/components/EventCard.tsx`) so homepage listings stay identical to `/events`.
- **Loaders:** Shimmering skeleton cards matching `EventCard` aspect ratio (`aspect-[16/10]` media + text bars). No circular spinners.
- **Empty & Fallback States:** Composed, warm card with clear next steps (browse all events or host an event). Never show raw error traces or technical copy.
- **Badges:** Restraint over pill soup. Keep existing `CampusVerifiedBadge` for verified trust cues; avoid decorative uppercase status chips like `PARSED` or `LIVE SIMULATION`.

## 5. Layout Principles
- **Section Variety:** Never repeat the same layout family back-to-back on the landing page:
  1. *Coming up on campus* — Balanced 3-column live `EventCard` grid (CSS Grid, `grid-cols-1 md:grid-cols-3 gap-6`).
  2. *How CampusHub works* — Open 3-step horizontal timeline with coral numerals and a subtle connecting hairline (no heavy card boxes).
  3. *Built for everyone on campus* — Asymmetric 3-cell bento (`lg:grid-cols-12`): **Students** spans `lg:col-span-7` as the anchor feature tile, while **Club Organizers** and **Campus Staff** stack neatly inside `lg:col-span-5` with bottom-aligned action links.
  4. *Where student life actually happens* — Full-width campus photography spread above 3 open hairline-divided columns.
- **Container & Rhythm:** Centered `max-w-6xl mx-auto` containment with generous vertical breathing room (`py-16 sm:py-24`). Explicit single-column collapse below `768px` (`grid-cols-1`). Zero flexbox percentage math. Zero overlapping text over images without a dark scrim guaranteeing WCAG AA contrast.

## 6. Motion & Interaction
- **Reduced Motion:** Always respect `prefers-reduced-motion` (`useReducedMotion()` from `framer-motion` / existing CSS media query).
- **Transitions:** Smooth spring/editorial easing (`[0.16, 1, 0.3, 1]`), subtle scroll-in reveals (`whileInView` with `viewport={{ once: true, amount: 0.2 }}`).
- **Performance:** Animate exclusively `transform` and `opacity`. Keep the live events fetch isolated inside its own `'use client'` component (`src/components/UpcomingEventsPreview.tsx`).

## 7. Anti-Patterns (Banned)
- No developer jargon: Gemini API keys, `localStorage`, client-side parsing, server logs, `PENDING AUDIT`, `Architecture // 01`, `LIVE SIMULATION`, or `Zero-AI Direct Entry`.
- No fake macOS window chrome, red/yellow/green dots, or mock URL bars.
- No monospace `//` kickers or `01 //` numbering.
- No emojis in visible UI copy or markup (use Lucide icons consistently).
- No pure black (`#000000`), purple/blue AI gradients, or neon outer glows.
- No AI copywriting clichés ("Elevate", "Seamless", "Unleash", "Next-Gen").
- No modifying the Hero section, *Built for Kalvium* pillar strip, Navbar, or Footer in this task.

## 8. Auth Split-Screen (`/login` & `/register`)
- **Full-Bleed 50/50 Split (`min-h-[100dvh]`):** Global navbar and footer are hidden on `/login` and `/register`; `/register` redirects cleanly to `/login` preserving `redirect` and `role` query params.
- **Left Panel (Desktop):** Warm Espresso Charcoal (`#17140F`, never pure `#000000`) with a subtle `40px` cream grid overlay (`rgba(250, 246, 240, 0.05)`), soft coral ambient vignette, dark-variant `CampusHub` logo, clear student value headline, and 5 concise campus benefit rows with coral check icons.
- **Right Panel:** Clean `#FFFFFF` (light) / `#211E18` (dark) dotted surface with a minimal `Back to home` + `ThemeToggle` top row, centered `CampusHubLogo`, welcoming title, optional portal context pill, **single `"Continue with Google"` CTA** (`#17140F` fill on light, `#FAF6F0` fill on dark, min `48px` height), Terms/Privacy links, and a compact mobile value summary below `< 1024px`.
- **Single Auth Flow:** No email/password fields, no password-reset link, and no separate registration form on `/login` or `/register`.
