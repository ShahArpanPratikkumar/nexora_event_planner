<div align="center">

# NEXORA

**Three Minds. One Extraordinary Event.**

An intelligent, autonomous multi-agent event planning platform powered by **Google Gemini**, where three specialized AI agents collaborate, audit, and self-correct to turn an event brief into a validated execution blueprint.

[![Live Demo](https://img.shields.io/badge/Live%20App-nexora--event--planner.vercel.app-8B5CF6?style=for-the-badge&logo=vercel&logoColor=white)](https://nexora-event-planner.vercel.app/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-nexora__event__planner-101016?style=for-the-badge&logo=github&logoColor=white)](https://github.com/ShahArpanPratikkumar/nexora_event_planner)

</div>

---

## Why NEXORA?

Single-prompt AI chatbots often hallucinate timelines, overlook schedule overlaps, and invent unrealistic budgets. **NEXORA** solves this by separating planning, financial execution, and adversarial risk auditing into **three independent AI specialists** backed by deterministic validation and a bounded self-correction loop.

---

## Documentation

- [**System Architecture**](docs/ARCHITECTURE.md) — Multi-agent loop, SSE streaming, dual-mode DB persistence, and auth model.
- [**REST API Reference**](docs/API.md) — Full endpoint reference, request/response envelopes, and auth rules.
- [**Deployment & Setup Guide**](docs/DEPLOYMENT.md) — Environment variables, local development, and Vercel serverless deployment.

---

## Multi-Agent Architecture

```mermaid
flowchart LR
    U[5-Step Event Brief] --> M[01. Mastermind\nThe Strategist]
    M -->|Phases, Roles & HH:MM Timeline| W[02. Workhorse\nThe Executor]
    W -->|9-Category Budget & Checklist| D[03. Devil's Advocate\nThe Validator]
    D -->|Issues Detected| L{Bounded Revision Loop\nMax 2 Rounds}
    L -->|Schedule Fix| M
    L -->|Budget Fix| W
    D -->|Approved / Validated| F[Final Event Intelligence Dashboard]
```

### The Three Specialized Agents

| Agent | Role | Core Responsibility |
| :--- | :--- | :--- |
| **Mastermind** | The Strategist | Translates constraints, guest count, and event format into phased objectives, role ownership, and a conflict-free `HH:MM` run-of-show. |
| **Workhorse** | The Executor | Models a mathematically verified 9-category budget under the user's hard cap, calculates per-guest costs, and builds a due-dated operations checklist. |
| **Devil's Advocate** | The Validator | Audits schedules for overlaps, inspects reserve margins and venue blind spots, and triggers targeted self-correction rounds when issues are found. |

---

## Key Features

- **Interactive Landing Experience**: Animated hero typography, live 3-agent topology visualization, 5-stage process flow, and a multi-scenario product preview (`Tech Summit`, `AI Hackathon`, `Executive Gala`).
- **5-Step Guided Event Wizard (`/create-event`)**: Captures event identity, schedule window, guest count, venue format (`Indoor` / `Outdoor` / `Hybrid`), budget cap, spending priorities, and preferences—with `sessionStorage` draft persistence and 1-click presets.
- **Real-Time SSE AI Orchestration (`/events/:id/orchestrate`)**: Streams live backend execution status, per-agent progress, validation feedback, and self-correction rounds directly to the UI.
- **Event Intelligence Command Center (`/events/:id`)**:
  - **Overview**: Executive summary, guest capacity, budget status, and Devil's Advocate validation verdict.
  - **Schedule**: Chronological `HH:MM` timeline with task priorities, dependencies, responsible roles, and conflict warnings.
  - **Budget**: Interactive Recharts donut chart across 9 categories, estimated vs. actual expense tracking, and per-guest cost.
  - **Checklist**: Persistent task manager with add, edit, delete, completion toggles, and status filters.
  - **Risk Intelligence**: Severity-ranked risks (`Critical`, `High`, `Medium`, `Low`), potential impacts, and mitigations.
  - **Agent History**: Full outputs from Mastermind, Workhorse, Devil's Advocate, and revision history.
- **Exports & Outreach**: 1-click **PDF Blueprint Export** (`jsPDF`), **Copy Executive Brief**, and a **Vendor & Sponsor Outreach** draft generator.
- **Authentication & Demo Mode**: Salted `scrypt` password hashing, token-based sessions, **Forgot Password** reset flow, and a clearly labeled read-only **Limited Demo Mode** for first-time visitors.
- **Dark & Light Theme**: Persistent theme switching with reduced-motion accessibility support.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion (`motion/react`), Recharts, Lucide Icons, `jsPDF`
- **Backend**: Node.js, Express, Zod validation, Server-Sent Events (SSE)
- **AI Engine**: `@google/genai` (`gemini-3.5-flash-lite`) with structured JSON schemas & programmatic math/schedule validation
- **Database**: MongoDB (via Mongoose) with automatic local JSON datastore fallback (`.data/store.json` locally, `/tmp/.data/store.json` on serverless)
- **Deployment**: Vercel (`vercel.json` + serverless `api/index.ts`)

---

## Project Structure

```text
├── api/
│   └── index.ts                 # Vercel serverless entry point
├── lib/
│   ├── ai/
│   │   ├── agents/              # Mastermind, Workhorse & Devil's Advocate agents
│   │   ├── prompts/             # Role-specific system prompts
│   │   ├── orchestrator.ts      # Bounded multi-agent loop & SSE event emitter
│   │   ├── provider.ts          # Google Gemini structured output provider
│   │   ├── schemas.ts           # Zod & Gemini response schemas
│   │   └── validator.ts         # Deterministic schedule & budget math checks
│   ├── auth/                    # Token middleware, scrypt hashing & rate limiting
│   ├── db/                      # Mongoose models & dual MongoDB/JSON repository
│   ├── demo/                    # Preloaded sample event blueprints
│   ├── types.ts                 # Shared TypeScript interfaces
│   └── validation.ts            # Request validation schemas
├── public/
│   └── favicon.svg              # Custom NEXORA brand icon
├── src/
│   ├── components/              # Navbar, Footer, Sidebar, AgentVisualization, Charts, Wizard
│   ├── context/                 # AuthContext, ThemeContext, ToastContext
│   ├── lib/                     # API client, PDF export, formatting utilities
│   └── pages/                   # Landing, Auth, Dashboard, CreateEvent, Orchestration, EventResults
├── server.ts                    # Express API server & Vite middleware
├── vercel.json                  # Vercel build & SPA/API rewrite config
└── package.json
```

---

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/ShahArpanPratikkumar/nexora_event_planner.git
cd nexora_event_planner
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root (refer to `.env.example`):

```env
GEMINI_API_KEY="your_google_gemini_api_key"
GEMINI_MODEL="gemini-3.5-flash-lite"
MONGODB_URI="mongodb://127.0.0.1:27017/the_agent_trio"
SESSION_SECRET="your_random_session_secret"
APP_URL="http://localhost:3000"
```

> **Note:** If `MONGODB_URI` is omitted or unreachable, NEXORA automatically falls back to a persistent local JSON store in `.data/store.json`.

### 4. Run in development

```bash
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

### 5. Build & Type-Check

```bash
npm run lint
npm run build
```

---

## Live Deployment

- **Production URL:** [https://nexora-event-planner.vercel.app/](https://nexora-event-planner.vercel.app/)
- **Repository:** [https://github.com/ShahArpanPratikkumar/nexora_event_planner](https://github.com/ShahArpanPratikkumar/nexora_event_planner)

---

<div align="center">
Built with precision for autonomous event orchestration.
</div>
