# Deployment & Environment Guide

## Environment Variables

Create a `.env` file in the project root (based on `.env.example`):

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | For live AI | — | Google Gemini API key used by Mastermind, Workhorse, and Devil's Advocate. |
| `MONGODB_URI` | Optional | Local JSON | MongoDB Atlas connection string. If omitted or unreachable, NEXORA falls back to `.data/store.json` (or `/tmp/.data/store.json` on Vercel). |
| `SESSION_SECRET` | Recommended | Ephemeral fallback | Secret key used to sign/verify session tokens. Set a strong random string in production. |
| `GOOGLE_CLIENT_ID` | Optional | — | Enables Google Sign-In on `/login` and `/register`. |
| `PORT` | Optional | `3000` | Local Express server port. |

---

## Local Development

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Start Express + Vite dev server
npm run dev
```

Visit `http://localhost:3000`.

### Verification Commands

```bash
# TypeScript typecheck
npm run lint

# Production frontend bundle (outputs to dist/)
npm run build
```

---

## Vercel Deployment

NEXORA includes a preconfigured Vercel setup:
* **`vercel.json`** routes `/api/(.*)` to the serverless Express adapter (`/api/index`) and all non-API routes to `/index.html` for SPA routing.
* **`api/index.ts`** wraps `createApp()` from `server.ts` as a cached Vercel serverless handler with JSON error fallback.
* **`server.ts`** skips loading Vite dev middleware and `.env` file reads when `process.env.VERCEL` is set, keeping the serverless bundle lightweight.

### Deploying to Vercel

1. Connect the GitHub repository to Vercel.
2. Add your environment variables (`GEMINI_API_KEY`, `MONGODB_URI`, `SESSION_SECRET`, and optionally `GOOGLE_CLIENT_ID`) in **Vercel Project Settings → Environment Variables**.
   > **Note:** Always set `MONGODB_URI` in production on Vercel—serverless `/tmp` storage is ephemeral across cold starts.
3. Deploy from `main`. Vercel runs `npm install --legacy-peer-deps` and `npm run build` automatically.
4. Verify deployment health at `https://<your-domain>/api/health`.
