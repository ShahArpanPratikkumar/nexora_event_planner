# NEXORA REST API Reference

All endpoints are served under `/api/*`. Protected routes require an `Authorization: Bearer <token>` header (or `?token=<token>` for `EventSource` SSE streams).

Every response follows a consistent JSON envelope:

```json
// Success
{ "success": true, "data": { ... } }

// Error
{ "success": false, "error": "Human-readable message", "code": "OPTIONAL_CODE", "fieldErrors": { ... } }
```

---

## System & Health

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns service status, `uptimeSeconds`, `timestamp`, `dbMode`, and `aiConfigured`. |
| `GET` | `/api/system/status` | Public | Returns AI provider/model metadata, `dbMode`, and Google OAuth configuration flags. |

---

## Authentication (`/api/auth/*`)

Rate-limited (`30 requests / 60s`).

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new organizer account (`name`, `email`, `password` min 8 chars). Returns `{ user, token }`. |
| `POST` | `/api/auth/login` | Public | Sign in with email and password. Returns `{ user, token }`. |
| `POST` | `/api/auth/google` | Public | Verify a Google ID token (`credential`) against `GOOGLE_CLIENT_ID`. |
| `POST` | `/api/auth/demo` | Public | Enter the preloaded read-only Demo Workspace. |
| `POST` | `/api/auth/forgot-password` | Public | Generate a 6-digit password reset code. |
| `POST` | `/api/auth/reset-password` | Public | Reset password using `email`, `code`, and `newPassword`. |
| `POST` | `/api/auth/logout` | Required | Revoke the current session token. |
| `GET` | `/api/auth/me` | Required | Fetch the currently authenticated user profile. |

---

## Events (`/api/events/*`)

All event routes are user-scoped (`event.userId === req.user.sub`). Write/clone/delete actions also require a non-demo account (`requireFullAccount`).

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Required | List all user events enriched with `latestPlanSummary` and `checklistProgress`. |
| `POST` | `/api/events` | Full Account | Create a new event brief (validated by `createEventSchema`). |
| `GET` | `/api/events/:id` | Required | Get full event detail: `event`, `plan`, `planHistory`, `checklist`, `expenses`, and `activeJob`. |
| `PUT` | `/api/events/:id` | Required | Update event metadata and preferences (validated by `updateEventSchema`). |
| `DELETE` | `/api/events/:id` | Full Account | Delete an event and cascade-delete its plans, checklist tasks, and expenses. |
| `POST` | `/api/events/:id/duplicate` | Full Account | Clone an existing event into a new `" (Copy)"` draft event. |
| `GET` | `/api/events/:id/export` | Required | Export the complete event, latest plan, checklist, and expenses as JSON. |

---

## AI Orchestration (`/api/ai/*`)

Rate-limited (`12 requests / 60s`). Plan generation/review requires a non-demo account (`requireFullAccount`).

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/ai/generate-plan` | Full Account | Start a 3-agent orchestration job for `{ eventId }`. Returns `{ job }`. |
| `POST` | `/api/ai/regenerate-plan` | Full Account | Start a new orchestration version for `{ eventId }`. Returns `{ job }`. |
| `POST` | `/api/ai/review-plan` | Full Account | Run a standalone Devil's Advocate audit on the latest plan for `{ eventId }`. |
| `GET` | `/api/ai/jobs/:jobId` | Required | Poll the current `OrchestrationJobState`. |
| `GET` | `/api/ai/jobs/:jobId/stream` | Required | Server-Sent Events (SSE) stream emitting live `OrchestrationJobState` updates. |

---

## Checklist (`/api/checklist/*`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/checklist` | Required | Create a checklist task (`eventId`, `title`, `description`, `priority`, `dueDate`, `assignedRole`, `category`). |
| `PUT` | `/api/checklist/:id` | Required | Update task fields or toggle `completed`. |
| `DELETE` | `/api/checklist/:id` | Required | Delete a checklist task. |

---

## Budget & Expenses (`/api/budget/*`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/budget/:eventId` | Required | Get budget summary, category breakdown, recorded expenses, `totalActualSpent`, and `remainingActualBudget`. |
| `POST` | `/api/budget/expenses` | Required | Record an actual expense (`eventId`, `category`, `title`, `amount`, `vendor`, `date`, `notes`). |
| `PUT` | `/api/budget/expenses/:id` | Required | Update an existing recorded expense. |
| `DELETE` | `/api/budget/expenses/:id` | Required | Delete a recorded expense. |
