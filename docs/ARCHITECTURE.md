# NEXORA Architecture

NEXORA is an autonomous multi-agent event planning platform built with a React 19 SPA frontend, an Express API server, Mongoose/MongoDB persistence (with automatic local JSON fallback), and Google Gemini structured-output orchestration.

---

## High-Level System Diagram

```
+-------------------------------------------------------------------+
|                        React 19 Frontend                          |
|  LandingPage | EventWizard | OrchestrationPage | EventResultsPage |
|  DashboardPage | AuthPage  | exportUtils (CSV/.ics) | pdfExport   |
+---------------------------------+---------------------------------+
                                  |
                     HTTPS / REST + SSE (/api/*)
                                  |
+---------------------------------v---------------------------------+
|                      Express Server (server.ts)                   |
|  - Auth & Rate Limiting (authRateLimit, aiRateLimit, requireAuth) |
|  - Zod Request Validation (lib/validation.ts)                     |
|  - Vercel Serverless Adapter (api/index.ts)                       |
+----------------+---------------------------------+----------------+
                 |                                 |
+----------------v----------------+   +------------v----------------+
|    AI Orchestrator (lib/ai/)    |   |   Repository (lib/db/)      |
|  1. Mastermind Agent            |   |  - MongoDB Atlas (Mongoose) |
|  2. Workhorse Agent             |   |  - Local JSON Fallback      |
|  3. Devil's Advocate Agent      |   |    (.data/store.json or     |
|  - Bounded 2-Round Self-Fix     |   |     /tmp/.data/store.json)  |
|  - Programmatic Schedule Check  |   +-----------------------------+
+---------------------------------+
```

---

## Multi-Agent Orchestration Pipeline

Orchestration is managed by `lib/ai/orchestrator.ts` and runs asynchronously per job (`OrchestrationJobState`), streaming live updates via Server-Sent Events (`GET /api/ai/jobs/:jobId/stream`) with automatic client polling fallback (`subscribeToOrchestrationJob` in `src/lib/api.ts`).

### 1. Mastermind (`lib/ai/agents/mastermind.ts`)
* **Role:** Planning & Strategy Agent
* **Responsibilities:**
  * Produces the executive `eventStrategy` and `keyObjectives`.
  * Defines team `responsibilities` (`role`, `scope`) and `essentialResources`.
  * Builds a chronological `HH:MM` run-of-show `schedule` within the event's `startTime` and `endTime`.

### 2. Workhorse (`lib/ai/agents/workhorse.ts`)
* **Role:** Execution & Budget Agent
* **Responsibilities:**
  * Allocates the event budget across 9 categories (`Venue`, `Food & Catering`, `Decoration & Lighting`, `Audio/Visual & Tech`, `Entertainment & Speakers`, `Marketing & Invitations`, `Logistics & Transport`, `Staffing & Security`, `Contingency Reserve`).
  * Enforces the user's `totalBudget` cap and computes `estimatedCostPerGuest` and `remainingBudget`.
  * Generates due-dated operational `ChecklistTaskRecord` items.

### 3. Devil's Advocate (`lib/ai/agents/devils-advocate.ts`)
* **Role:** Validation & Risk Agent
* **Responsibilities:**
  * Audits the combined strategy, schedule, and budget for schedule overlaps, thin contingency reserves, and venue/logistics blind spots.
  * Produces `riskAnalysis` with severity levels and mitigations, plus an `overallAssessment`.
  * Assigns `validationStatus` (`Approved`, `Approved with warnings`, or `Needs revision`).

### Bounded Self-Correction (`MAX_REVIEW_ROUNDS = 2`)
If Devil's Advocate flags blocking issues, the orchestrator routes targeted revision feedback back to Mastermind and/or Workhorse for up to **2 review rounds**. Programmatic schedule validation (`validateAndAnnotateSchedule` in `lib/ai/validator.ts`) also checks for time overlaps and out-of-range blocks.

---

## Data Persistence (`lib/db/repository.ts`)

NEXORA supports dual-mode persistence behind a unified `repository` interface:
1. **MongoDB Atlas (`mongodb`):** Used when `MONGODB_URI` is configured (`mongodb://` or `mongodb+srv://`). Schemas are defined in `lib/db/models.ts` for `User`, `Event`, `EventPlan`, `ChecklistTask`, and `BudgetExpense`.
2. **Local JSON Store (`local`):** Automatically activated when `MONGODB_URI` is unset or unreachable. Stores data atomically in `.data/store.json` (or `/tmp/.data/store.json` on Vercel).

---

## Security & Authentication (`lib/auth/`)

* **Session Tokens:** Signed tokens verified by `requireAuth` (`lib/auth/middleware.ts`), kept strictly in memory on the client (`src/lib/api.ts`) rather than `localStorage`.
* **Password Hashing:** Salted cryptographic hashes via `hashPassword` / `verifyPassword` in `lib/auth/security.ts`.
* **Rate Limiting:** Separate sliding-window rate limiters for auth (`30 req/min`) and AI orchestration (`12 req/min`).
* **Demo Mode:** Preloaded workspace (`ensureDemoWorkspace` in `lib/demo/sampleData.ts`) guarded by `requireFullAccount` on write/AI endpoints so demo visitors can explore blueprints safely without mutating production AI quotas.
