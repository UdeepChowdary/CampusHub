# Landing Page Middle-Section Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign CampusHub's landing page middle sections to be warm, student-friendly, and jargon-free — adding a live upcoming events preview and replacing developer-centric sections while leaving the Hero, *Built for Kalvium* strip, Navbar, and Footer untouched.

**Architecture:** Extract the live upcoming events fetch/render state into a focused client component (`src/components/UpcomingEventsPreview.tsx`) that queries `/api/events?dateFilter=UPCOMING&sortBy=soonest&limit=3` and reuses `EventCard`. Refactor only the middle sections of `src/app/page.tsx` to match the layout variety, typography, palette, and anti-patterns codified in `DESIGN.md`.

**Tech Stack:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS v3, Framer Motion (`framer-motion`), Lucide Icons (`lucide-react`).

**Spec:** [2026-12-26-landing-page-redesign-design.md](file:///c:/Users/udeep/OneDrive/Desktop/kalvium/projectFiles/kalviumProject/Kalvium_Projuct/docs/superpowers/specs/2026-12-26-landing-page-redesign-design.md) and [DESIGN.md](file:///c:/Users/udeep/OneDrive/Desktop/kalvium/projectFiles/kalviumProject/Kalvium_Projuct/DESIGN.md).

## Global Constraints
- Leave Hero section (`src/app/page.tsx` hero), *Built for Kalvium* 3-pillar strip, final Trust Callout, `Navbar.tsx`, and `Footer.tsx` completely unchanged.
- Do not modify backend API routes, `tailwind.config.ts`, `globals.css`, or `layout.tsx`.
- Single accent color locked to Kalvium Coral (`#D44A32`); full light and dark mode support (`kalvium-*` / `kalvium-dark-*`).
- Zero banned dev copy (`Architecture // 01`, `LIVE SIMULATION`, `localStorage`, Gemini API key, server logs, `PENDING AUDIT`, `PARSED`, `Zero-AI Direct Entry`, `//` monospace labels) and zero emojis in UI copy.
- Zero AI clichés (`Elevate`, `Seamless`, `Unleash`, `Next-Gen`), zero fake macOS window chrome, explicit single-column mobile collapse (`grid-cols-1`), and `useReducedMotion()` support for Framer Motion reveals.
- Keep commits deferred (the workspace already has unrelated uncommitted modifications).

## Review Focus
- `/api/events` returns an empty list (`events: []`): show a composed, friendly empty-state card with links to `/events` and posting an event — no blank grid or error text.
- `/api/events` fails or returns HTTP 500/network error: fail gracefully to the same friendly fallback without console-spamming the user or showing raw error messages.
- Unmounted / slow response: display a 3-card skeleton matching `EventCard`'s `aspect-[16/10]` layout, and abort fetch on unmount to prevent state updates on unmounted components.
- 1 or 2 upcoming events returned (fewer than 3): render cleanly without awkward stretched cards or blank placeholder slots.
- Mobile viewport (`< 768px`) & dark mode: verify no horizontal overflow, readable contrast on overlays/buttons, and single-column stacking.

---

### Task 1: Create `UpcomingEventsPreview` Component

**Files:**
- Create: `src/components/UpcomingEventsPreview.tsx`

**Interfaces:**
- Consumes: `GET /api/events?dateFilter=UPCOMING&sortBy=soonest&limit=3` returning `{ events?: EventCardData[] }`; `EventCard` and `EventCardData` from `@/components/EventCard`.
- Produces: Default export `UpcomingEventsPreview(): JSX.Element` (no required props).

- [ ] **Step 1: Implement `src/components/UpcomingEventsPreview.tsx`**
  - Mark `"use client"`.
  - Fetch `/api/events?dateFilter=UPCOMING&sortBy=soonest&limit=3` inside `useEffect` with an `AbortController` cleanup.
  - Maintain explicit states: `loading: boolean`, `events: EventCardData[]`, `hasError: boolean`.
  - Render section header: *"Coming up on campus"*, short 1-line subtitle (*"Verified talks, workshops, and club gatherings happening soon."*), and a single-line `"Browse all events"` link to `/events` (min `44px` tap target).
  - While `loading`: show a 3-column skeleton (`grid-cols-1 md:grid-cols-3 gap-6`) matching `EventCard`'s `aspect-[16/10]` poster area plus 3 shimmer bars.
  - When `events.length > 0`: render responsive grid (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`) reusing `EventCard` (no `onSelectEvent`, so each card navigates directly to `/events/[id]`). Use `md:grid-cols-2` when `events.length === 2` and single centered max-width container when `events.length === 1` so fewer than 3 events never leave awkward empty columns.
  - When `!loading && (hasError || events.length === 0)`: render a composed, warm empty-state card with a `Calendar` icon, friendly copy (*"Fresh events are on the way"* / *"No upcoming events are scheduled just yet. Explore past campus highlights or post an event for your club."*), and links to `/events` and `/register?redirect=%2Fdashboard%2Forganizer&role=ORGANIZER`. No technical error text.
  - Wrap reveals in `motion.div` honoring `useReducedMotion()`.

- [ ] **Step 2: Verify TypeScript compiles cleanly for the new component**
  - Run `npx tsc --noEmit` (confirm zero errors referencing `UpcomingEventsPreview.tsx`).

---

### Task 2: Redesign Middle Sections in `src/app/page.tsx`

**Files:**
- Modify: `src/app/page.tsx` (only between the *Built for Kalvium* pillar strip and the final *Trust Callout* section, plus cleaning unused imports and the dead `PreviewCard` helper)

**Interfaces:**
- Consumes: `UpcomingEventsPreview` from `@/components/UpcomingEventsPreview`; existing `CampusVerifiedBadge`, `MagneticButton`, `useAuth`.
- Produces: Redesigned landing page keeping Hero, Brand Pillars strip, Trust Callout, Navbar, and Footer intact.

- [ ] **Step 1: Replace imports & remove unused state/helpers in `src/app/page.tsx`**
  - Import `UpcomingEventsPreview` from `@/components/UpcomingEventsPreview`.
  - Import `useReducedMotion` from `framer-motion`.
  - Remove unused `activeRoleTab`, `simulatedClash`, `organizerMode` states and unused imports (`ScanLine`, `SlidersHorizontal`, `Layers`, `AlertTriangle`, `Clock`, `Lock`, `Sparkles`, `StaggerGrid`, `TiltCard`, `AnimatePresence` if unused).
  - Remove the unused `pipeline` constant and unused `PreviewCard` helper function at the bottom of the file.

- [ ] **Step 2: Mount `<UpcomingEventsPreview />` right after the *Built for Kalvium* pillar strip**
  - Keep the Hero section and *Built for Kalvium* section completely unchanged.

- [ ] **Step 3: Replace `Architecture // 01` with 3-step open timeline ("How CampusHub works")**
  - No heavy card boxes, no `//` monospace tags, no pinging dot.
  - Heading: *"How CampusHub works"* with brief plain subtitle (*"Getting an event from idea to everyone's calendar takes three simple steps."*).
  - Open 3-column horizontal timeline (`grid-cols-1 md:grid-cols-3 gap-10`) with coral numbered circles (`1`, `2`, `3`), Lucide icons, subtle connecting line on desktop (`hidden md:block`), and plain-language descriptions:
    1. *Share a poster or details* — Clubs upload a flyer or fill in the event basics in seconds.
    2. *Reviewed by campus staff* — Every listing is double-checked for room availability and accuracy before going live.
    3. *Save it, clash-free* — Approved events appear in the campus feed and fit around your personal schedule.

- [ ] **Step 4: Replace the mock browser console with an asymmetric 3-cell bento ("Built for everyone on campus")**
  - No macOS dots, no fake URL bar, no `LIVE SIMULATION` badge, no jargon.
  - Heading: *"Built for everyone on campus"* + concise subtitle.
  - Asymmetric CSS grid (`grid-cols-1 lg:grid-cols-12 gap-6`):
    - **Students** (`lg:col-span-7`): warm tinted anchor card (`bg-kalvium-coral-tint/60 dark:bg-kalvium-dark-coral-tint`), `GraduationCap` icon, plain headline (*"Spend less time hunting, more time showing up."*), 3 short benefits (verified events only, instant saves to your schedule, automatic clash warnings), and a bottom-aligned link `"Explore student portal"` → `/register?redirect=%2Fdashboard%2Fstudent&role=STUDENT`.
    - Right stack (`lg:col-span-5 flex flex-col gap-6`):
      - **Club Organizers** card: `PenTool` icon, plain headline (*"Turn a poster into a published event."*), 2 short benefits (upload a flyer or enter details directly, track review status in one place), bottom-aligned link `"Post an event"` → `/register?redirect=%2Fdashboard%2Forganizer&role=ORGANIZER`.
      - **Campus Staff** card: `ShieldCheck` icon, plain headline (*"Approve listings with confidence."*), 2 short benefits (compare flyers against event details, prevent double-booked campus venues), bottom-aligned link `"Open staff portal"` → `/register?redirect=%2Fdashboard%2Fmanager&role=CAMPUS_MANAGER`.
  - Keep every card flex-col with `mt-auto` on the bottom action link and min `44px` tap height.

- [ ] **Step 5: Soften "Where student life actually happens"**
  - Keep the large Unsplash campus photo spread, location pills (switch from `font-mono` to normal `font-sans`), overlay gradient, and 3 hairline-divided category columns (*Keynotes & Tech Symposiums*, *Cultural & Performing Arts*, *Student Societies & Chapters*).
  - Remove `Campus Pulse // University Life` kicker and `01 //`, `02 //`, `03 //` monospace counters (use clean coral category labels or subtle numbering without `//` or `font-mono`).

- [ ] **Step 6: Verify code quality & copy audit**
  - Search `src/app/page.tsx` and `src/components/UpcomingEventsPreview.tsx` for banned dev terms (`Architecture //`, `LIVE SIMULATION`, `localStorage`, `Gemini`, `PENDING AUDIT`, `Zero-AI`, `font-mono`).
  - Confirm Hero, *Built for Kalvium*, and final Trust Callout match their original markup.

---

### Task 3: End-to-End Verification

- [ ] **Step 1: Type check and lint**
  - Run `npx tsc --noEmit` to confirm zero TypeScript errors across modified/created files.
- [ ] **Step 2: Check running app in the browser**
  - Delegate a browser check on `http://localhost:3000` (desktop + mobile scroll-through of the middle sections, plus checking dark mode toggle and console errors) to confirm clean rendering, live events or graceful fallback, no horizontal overflow, and readable contrast.
