<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/campus-hub-header-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="public/brand/campus-hub-header-light.png" />
  <img alt="CampusHub" src="public/brand/campus-hub-header-light.png" width="280" />
</picture>

Verified campus events platform built with Next.js 14 and Firebase — turn event flyers into staff-approved listings with automatic schedule clash detection.

**[Live Demo](https://campus-hub-lilac.vercel.app)** · **[Watch Launch Video](docs/campushub-launch-edit.mp4)** · **[Releases (v1.1.0)](https://github.com/UdeepChowdary/CampusHub/releases)** · **[Quick Start](#quick-start)** · **[API Reference](#api-reference)**

</div>

![CampusHub landing page preview](docs/assets/campushub-hero.png)

> **[Watch the 34-second 1080p launch video (`docs/campushub-launch-edit.mp4`)](https://github.com/UdeepChowdary/CampusHub/blob/main/docs/campushub-launch-edit.mp4)** — covers verified discovery, Google-only onboarding, the three campus portals, and clash-free scheduling.

## Why CampusHub exists

Campus event updates usually live in scattered WhatsApp blasts, Instagram screenshots, and outdated posters. Students miss good workshops, organizers answer the same venue questions ten times, and rooms get double-booked.

**CampusHub** replaces that with one verified flow: clubs upload a flyer (or fill in the basics), optional Gemini Vision extracts the details with field-level confidence, campus staff approve every listing before it goes live, and students save events to a personal schedule that flags time overlaps automatically.

## Quick start

```bash
git clone https://github.com/UdeepChowdary/CampusHub.git
cd CampusHub
npm install
cp .env.example .env
# Fill in your Firebase Client & Admin credentials in .env
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> **Note on AI keys:** Gemini API keys are entered directly on the user's device and kept only in browser `localStorage` — no Gemini key is required in `.env` or stored on the server.

## What's inside

| Role | Portal | Key Capabilities |
| :--- | :--- | :--- |
| **Student** | `/dashboard/student` | Browse staff-verified events, save to a clash-checked schedule, enroll in events, upload participation certificates/awards, and propose events. |
| **Organizer** | `/dashboard/organizer` | Upload event flyers for AI extraction or submit manually, check duplicate/venue collisions, track review status, and request post-approval edits or removals. |
| **Campus Manager** | `/dashboard/manager` | Side-by-side poster verification studio, inline edits before approving, field/poster diff review for edit requests, deletion review, attendee rosters, student achievement oversight, and full audit history. |

### Highlights
- **Google-only institutional sign-in** — Domain-gated (`@kalvium.community` / `@kalvium.com`) Firebase Auth with a server-enforced Firestore student allowlist.
- **Anti-hallucination poster extraction** — Ambiguous or missing poster details return `"Not specified"` / `"Needs verification"` instead of fabricated values, with `HIGH` / `MEDIUM` / `LOW` confidence tags.
- **Multi-day events & client-side image compression** — Native `endDate` support across filters/clash detection and automatic poster compression before upload.
- **Mathematical clash engine** — Flags overlapping events (`startA < endB && startB < endA`) while allowing back-to-back sessions and handling overnight spans.
- **Post-approval modification workflow** — Live event details stay intact until a campus manager approves proposed updates.

## How it works

```mermaid
flowchart LR
    A[Poster upload or manual form] --> B[Optional Gemini extraction]
    B --> C[Duplicate & venue clash check]
    C --> D[Submitted for staff review]
    D --> E{Campus Manager Studio}
    E -- Approve --> F[Verified public feed]
    E -- Decline --> G[Feedback sent to submitter]
    F --> H[Student saves & enrolls with clash checks]
```

## Environment setup

Copy `.env.example` to `.env` and configure your Firebase project:

```env
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Firebase Client SDK
NEXT_PUBLIC_FIREBASE_API_KEY=""
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=""
NEXT_PUBLIC_FIREBASE_PROJECT_ID=""
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=""
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=""
NEXT_PUBLIC_FIREBASE_APP_ID=""

# Firebase Admin SDK
FIREBASE_PROJECT_ID=""
FIREBASE_CLIENT_EMAIL=""
FIREBASE_PRIVATE_KEY=""
```

Provision roles via the included CLI helper:

```bash
node scripts/set-role.mjs <email> <STUDENT|ORGANIZER|CAMPUS_MANAGER>
```

*(Sign out and sign back in after updating a user's role so their token claims refresh.)*

## Directory structure

```text
├── DESIGN.md                    # Typography, color, layout & auth design guide
├── firestore.rules              # Firestore security & RBAC rules
├── storage.rules                # Firebase Storage rules for posters
├── scripts/
│   ├── set-role.mjs             # Assign STUDENT / ORGANIZER / CAMPUS_MANAGER claims
│   ├── seed-roles.mjs           # Seed demo accounts
│   ├── verify-clash.mjs         # Interval clash matrix verification
│   ├── verify-student-event-flow.mjs
│   └── e2e-firebase.mjs         # End-to-end Firebase lifecycle test
└── src/
    ├── middleware.ts            # Edge route protection & CSRF checks
    ├── app/
    │   ├── api/                 # Route handlers (auth, events, AI, manager, saved)
    │   ├── dashboard/           # student/, organizer/, manager/ (+ manager/history/)
    │   ├── events/              # Public verified feed & event detail pages
    │   ├── login/ & register/   # Google-only split-screen auth (/register redirects to /login)
    │   ├── schedule/            # Chronological schedule & clash alerts
    │   └── page.tsx             # Landing page with live upcoming events preview
    ├── components/              # Shared UI, EventCard, EditEventModal, verification modals
    ├── context/                 # AuthContext & ThemeContext
    └── lib/                     # Firebase SDKs, auth guards, clash engine, time & compression utils
```

## API reference

### Public & Student
- `GET /api/events` — Verified (`APPROVED`) events with search, category, and date filters (`ALL`, `UPCOMING`, `TODAY`, `TOMORROW`, `THIS_WEEK`, `PAST`).
- `GET /api/events/[id]` — Event details (`PENDING` events are restricted to the owner or a manager).
- `GET /api/saved` — Authenticated student's saved events, chronological groups, and overlap details.
- `POST /api/saved/toggle` · `POST /api/saved/check-clash` — Save/unsave events and preview time conflicts.
- `GET /api/student/enrolled` · `GET /api/student/participations` — Registrations and uploaded certificates/awards.

### Organizer & Submissions
- `POST /api/ai/analyze-poster` — Extracts structured event fields with optical confidence tiers.
- `POST /api/organizer/submit` — Creates a new event draft (`PENDING` until approved).
- `POST /api/organizer/check-conflicts` — Title similarity and venue scheduling checks.
- `GET /api/organizer/events` · `DELETE /api/organizer/events/[id]` — Manage submissions and drafts.
- `POST /api/events/[id]/modify` · `DELETE /api/events/[id]/modify` — Request or withdraw edits on approved events.

### Campus Manager
- `GET /api/manager/pending` — Pending submissions, deletion requests, and modification requests.
- `POST /api/manager/verify` — Approve (with optional inline edits) or decline submissions.
- `POST /api/manager/modifications` — Approve or reject proposed edits to live events.
- `GET /api/manager/history` · `GET /api/manager/achievements` — Audit history and student credentials.

## Verification & scripts

```bash
npm run verify-clash                      # Overlap math, back-to-back & overnight spans
npm run test:e2e                          # Full Firebase lifecycle test
node scripts/verify-student-event-flow.mjs
node scripts/test-poster-analysis.mjs
npm run build && npm start                # Production build check
```

## Security

- HTTP-only Firebase session cookies (`SameSite=Lax`) paired with HMAC-signed role cookies verified in `src/middleware.ts`.
- CSRF origin checks on mutating `/api/*` routes.
- Role elevation cannot be performed from the client; privileged roles are assigned server-side via `scripts/set-role.mjs`.
- Firestore and Storage rules live in [`firestore.rules`](firestore.rules) and [`storage.rules`](storage.rules). See [`SECURITY.md`](SECURITY.md) for reporting details.

## Releases & changelog

Track updates on the **[GitHub Releases](https://github.com/UdeepChowdary/CampusHub/releases)** page. Latest tagged release: **`v1.1.0`**.

---

[![Next.js 14](https://img.shields.io/badge/Next.js-14.2-black?style=flat&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%7C%20Firestore%20%7C%20Storage-orange?style=flat&logo=firebase)](https://firebase.google.com/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
[![Release](https://img.shields.io/github/v/release/UdeepChowdary/CampusHub)](https://github.com/UdeepChowdary/CampusHub/releases)

If CampusHub saved you setup time or inspired your own campus portal, consider giving it a star — it helps other students and builders find it.
