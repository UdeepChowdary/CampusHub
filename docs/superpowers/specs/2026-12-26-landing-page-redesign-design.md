# Landing Page Middle-Section Redesign

## Intent & Why
CampusHub's landing page currently feels developer-focused in its middle sections (`Architecture // 01`, `LIVE SIMULATION` mock browser window, `localStorage` / API key talk, and `//` monospace labels). The redesign makes the middle sections welcoming, clear, and useful for everyday students, club organizers, and campus staff while keeping the existing Hero section, Brand Pillars strip, Footer, palette (`#FAF6F0` / `#D44A32`), and light/dark mode intact.

## Goals, Non-Goals & Anti-Goals
- **Goals:**
  - Show real upcoming approved campus events directly on the homepage via `/api/events?dateFilter=UPCOMING&sortBy=soonest&limit=3`.
  - Explain how CampusHub works in 3 plain, jargon-free steps.
  - Present the Student, Club Organizer, and Campus Staff perspectives as clean visual cards instead of a fake browser simulation.
  - Remove monospace `//` labels and technical jargon from the middle sections, including the Campus Life photo spread.
- **Non-Goals:**
  - Do not modify the Hero section, the *Built for Kalvium* pillar strip, `Navbar.tsx`, or `Footer.tsx`.
  - Do not change fonts, theme colors, backend API routes, or unrelated components.
- **Anti-Goals:**
  - No mentions of Gemini API keys, `localStorage`, client-side parsing, server logs, `PENDING AUDIT`, `Architecture // 01`, or `LIVE SIMULATION` anywhere in the middle sections.
  - No mock macOS window chrome or fake URL bars.
  - No raw error messages or empty blank spaces if `/api/events` has no upcoming events or fails.

## Constraints
- Work within the existing Next.js 14 / Tailwind v3 / Framer Motion / Lucide stack.
- Reuse existing `EventCard` (`src/components/EventCard.tsx`), `CampusVerifiedBadge`, and `MagneticButton` components where appropriate.
- Maintain full light and dark mode compatibility (`kalvium-*` and `kalvium-dark-*` tokens).
- Keep all interactive links pointing to existing routes (`/events`, `/events/[id]`, `/register?...`, `/login`).

## Approaches Considered
1. **Live upcoming events + friendly walkthrough (Selected):** Pull real upcoming events from `/api/events` (with skeleton loading and a friendly fallback if none exist), replace `Architecture // 01` with 3 plain-language steps, replace the mock browser window with 3 clean role cards (Students, Clubs, Campus Staff), and soften the Campus Life section by dropping `//` monospace labels. *Why chosen:* Makes the landing page immediately useful for real students instead of feeling like a technical demo.
2. **Keep interactive tabs, rewrite copy:** Retain the existing role-switcher simulation without mock chrome or jargon. *Trade-off:* Zero API dependency, but visitors still cannot see real events before signing up.
3. **Short & visual:** Remove both the steps and simulator, keeping only the Campus Life spread and 3 role cards. *Trade-off:* Shortest page, but drops the event-posting/verification walkthrough.

## Design Summary (Middle Sections Only)
1. **Unchanged:** Hero section and *Built for Kalvium* 3-pillar strip.
2. **Coming up on campus** *(new)*: Clean header ("Coming up on campus" + "Browse all events" link to `/events`) and a 3-column responsive grid rendering approved upcoming events from `/api/events?dateFilter=UPCOMING&sortBy=soonest&limit=3` using `EventCard`. Includes a 3-card loading skeleton and a friendly empty/error fallback inviting visitors to browse all events or post an event.
3. **How CampusHub works**: Replaces `Architecture // 01` with 3 calm, connected steps in plain language:
   - *Share a poster or details* — Clubs upload a flyer or fill in the event basics in seconds.
   - *Reviewed by campus staff* — Every listing is double-checked for room availability and accuracy before going live.
   - *Save it, clash-free* — Approved events appear in the campus feed and fit around your personal schedule.
4. **Built for everyone on campus**: Replaces the mock browser console and `LIVE SIMULATION` badge with 3 clean, scannable cards for **Students**, **Club Organizers**, and **Campus Staff**, each with a short human benefit, 2–3 plain bullet points, and a single bottom-aligned action link to the matching registration/portal path.
5. **Where student life actually happens**: Keeps the large campus photo spread and 3 hairline-divided category columns (*Keynotes & Tech Symposiums*, *Cultural & Performing Arts*, *Student Societies & Chapters*), removing `Campus Pulse // University Life`, `01 //`–`03 //`, and monospace labels.
6. **Unchanged:** Final Trust Callout and Footer (tiny copy tweak left as builder's call only if needed — default: leave untouched).

## Left to the Builder
- Extract `src/components/UpcomingEventsPreview.tsx` as a small client component (or keep inline in `page.tsx`) — default: extract a small component so `page.tsx` stays clean and easy to read.
- Exact micro-copy phrasing, spacing, and subtle entrance animations using existing `framer-motion` patterns (no heavy scroll hijacking, honoring reduced motion).
- Clean up the unused `PreviewCard` helper and unused Lucide imports inside `src/app/page.tsx`.
