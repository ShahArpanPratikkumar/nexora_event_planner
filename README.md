# NEXORA — Autonomous Multi-Agent Event Planner

NEXORA is a full-stack AI event planning and operations command center powered by a **three-agent orchestration loop**:

1. **Mastermind** — Designs the executive strategy, team responsibilities, essential resources, and chronological `HH:MM` run-of-show schedule.
2. **Workhorse** — Allocates the 9-category budget within the user's ceiling, computes per-guest estimates, and generates due-dated operational checklist tasks.
3. **Devil's Advocate** — Audits the plan for schedule overlaps, thin contingency reserves, and venue/logistics blind spots, triggering up to 2 bounded self-correction rounds.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Motion, Recharts, Lucide Icons, jsPDF
- **Backend:** Express, Zod validation, SSE live orchestration streaming
- **Database:** MongoDB Atlas (Mongoose) with automatic persistent local JSON fallback (`.data/store.json`)
- **AI:** Google Gemini (`@google/genai`) with structured JSON schemas & programmatic validation
- **Deployment:** Node / `tsx` server + Vercel serverless adapter (`api/index.ts`)

---

## Key Features

- **5-Step Event Brief Wizard:** Capture event metadata, guest count, format, budget flexibility, spending priorities, and preferences.
- **Live Agent Orchestration:** Real-time Server-Sent Events (SSE) progress view with automatic polling fallback.
- **Interactive Event Blueprint:**
  - **Overview:** KPI cards, strategic objectives, team roles, and essential resources.
  - **Schedule:** Chronological run-of-show timeline with overlap warnings and `.ics` calendar export.
  - **Budget:** 9-category allocation vs. actuals chart, full expense CRUD, and CSV export.
  - **Checklist:** Priority/status/search filtering, bulk completion, and task CRUD + CSV export.
  - **Risk Intelligence:** Adversarial audit findings, severity ratings, and mitigations.
  - **Agent History:** Versioned plan snapshots and re-audit triggers.
- **Exports & Sharing:** PDF executive blueprint (`jsPDF`), JSON export, CSV export (budget & checklist), `.ics` calendar export, and one-click event duplication.
- **Workspace Modes:** Email/password auth, Google OAuth, and a preloaded read-only Demo Workspace.

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | For live AI | Google Gemini API key for Mastermind, Workhorse & Devil's Advocate |
| `MONGODB_URI` | Optional | MongoDB connection string (falls back to `.data/store.json` if omitted) |
| `SESSION_SECRET` | Recommended | Secret used to sign session tokens |
| `GOOGLE_CLIENT_ID` | Optional | Enables Google Sign-In on the auth page |
| `PORT` | Optional | Server port (defaults to `3000`) |

### 3. Run in development

```bash
npm run dev
```

The app and API server will start on `http://localhost:3000`.

---

## Available Scripts

- `npm run dev` — Start Express + Vite dev middleware (`tsx server.ts`)
- `npm run build` — Build production frontend bundle (`vite build`)
- `npm run start` — Start production server (`node server.ts`)
- `npm run lint` — Type-check with TypeScript (`tsc --noEmit`)

---

## API Overview

- `GET /api/health` — Service health & uptime check
- `GET /api/system/status` — AI, DB mode, and OAuth capability flags
- `POST /api/auth/*` — Register, login, Google OAuth, demo mode, password reset, logout
- `GET/POST /api/events` & `GET/PUT/DELETE /api/events/:id` — Event CRUD
- `POST /api/events/:id/duplicate` — Clone an existing event as a new draft
- `GET /api/events/:id/export` — Full JSON blueprint export
- `POST /api/ai/generate-plan` | `regenerate-plan` | `review-plan` — Multi-agent orchestration
- `POST/PUT/DELETE /api/checklist` — Operational checklist CRUD
- `GET/POST/PUT/DELETE /api/budget/expenses` — Actual expense tracking
