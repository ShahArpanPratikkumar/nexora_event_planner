import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type Request, type Response, type NextFunction } from 'express';

if (!process.env.VERCEL) {
  dotenv.config({ path: path.resolve(process.cwd(), '.env'), override: true });
}
import {
  getLatestJobForEvent,
  getOrchestrationJob,
  orchestrationEmitter,
  runStandalonePlanReview,
  startEventOrchestration,
} from './lib/ai/orchestrator.ts';
import { AIProviderError, getAIProvider } from './lib/ai/provider.ts';
import { requireAuth, type AuthenticatedRequest } from './lib/auth/middleware.ts';
import {
  createRateLimiter,
  hashPassword,
  revokeSessionToken,
  signSessionToken,
  verifyPassword,
} from './lib/auth/security.ts';
import { getDatabaseMode, initDatabase, repository } from './lib/db/repository.ts';
import { ensureDemoWorkspace } from './lib/demo/sampleData.ts';
import type {
  BudgetExpenseRecord,
  ChecklistTaskRecord,
  EventRecord,
  OrchestrationJobState,
  PublicUser,
  UserRecord,
} from './lib/types.ts';
import {
  aiEventRequestSchema,
  createChecklistSchema,
  createEventSchema,
  createExpenseSchema,
  loginSchema,
  registerSchema,
  updateChecklistSchema,
  updateEventSchema,
  updateExpenseSchema,
} from './lib/validation.ts';

function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    isDemo: Boolean(user.isDemo),
    createdAt: user.createdAt,
  };
}

function requireFullAccount(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (req.user?.isDemo) {
    res.status(403).json({
      success: false,
      code: 'DEMO_READ_ONLY',
      error: 'Demo Mode is a limited preview. Please sign in with Google or an account to create events and run live AI.',
    });
    return;
  }
  next();
}

function sendValidationError(res: Response, issues: Array<{ path: PropertyKey[]; message: string }>): void {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join('.') || 'form';
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  res.status(400).json({
    success: false,
    error: issues[0]?.message || 'Validation failed',
    fieldErrors,
  });
}

export async function createApp() {
  await initDatabase();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  const authRateLimit = createRateLimiter({ windowMs: 60_000, max: 30, label: 'auth' });
  const aiRateLimit = createRateLimiter({ windowMs: 60_000, max: 12, label: 'ai' });

  // ===========================================================================
  // SYSTEM STATUS & HEALTH (non-sensitive capability metadata)
  // ===========================================================================
  app.get('/api/health', (_req: Request, res: Response) => {
    const provider = getAIProvider();
    res.json({
      success: true,
      data: {
        status: 'ok',
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        dbMode: getDatabaseMode(),
        aiConfigured: provider.isConfigured(),
      },
    });
  });

  app.get('/api/system/status', (_req: Request, res: Response) => {
    const provider = getAIProvider();
    const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || null;
    res.json({
      success: true,
      data: {
        aiConfigured: provider.isConfigured(),
        provider: provider.name,
        model: provider.model,
        dbMode: getDatabaseMode(),
        googleAuthConfigured: Boolean(googleClientId),
        googleClientId,
      },
    });
  });

  // ===========================================================================
  // AUTHENTICATION ROUTES
  // ===========================================================================
  app.post('/api/auth/register', authRateLimit, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        sendValidationError(res, parsed.error.issues);
        return;
      }
      const { name, email, password } = parsed.data;
      const existing = await repository.findUserByEmail(email);
      if (existing) {
        res.status(409).json({
          success: false,
          error: 'An account with this email already exists. Please sign in instead.',
        });
        return;
      }

      const user: UserRecord = {
        id: crypto.randomUUID(),
        name,
        email,
        passwordHash: hashPassword(password),
        isDemo: false,
        createdAt: new Date().toISOString(),
      };
      await repository.createUser(user);

      const token = signSessionToken(user);
      res.status(201).json({
        success: true,
        data: {
          user: toPublicUser(user),
          token,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/login', authRateLimit, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        sendValidationError(res, parsed.error.issues);
        return;
      }
      const { email, password } = parsed.data;
      const user = await repository.findUserByEmail(email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        res.status(401).json({
          success: false,
          error: 'Invalid email or password.',
        });
        return;
      }

      const token = signSessionToken(user);
      res.json({
        success: true,
        data: {
          user: toPublicUser(user),
          token,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/google', authRateLimit, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
      if (!clientId) {
        res.status(501).json({
          success: false,
          code: 'GOOGLE_NOT_CONFIGURED',
          error: 'Google Sign-In is not configured on the server yet. Add GOOGLE_CLIENT_ID to .env.',
        });
        return;
      }

      const credential = typeof req.body?.credential === 'string' ? req.body.credential.trim() : '';
      if (!credential) {
        res.status(400).json({ success: false, error: 'Missing Google ID token credential.' });
        return;
      }

      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
      );
      if (!verifyRes.ok) {
        res.status(401).json({ success: false, error: 'Invalid or expired Google token.' });
        return;
      }

      const payload = (await verifyRes.json()) as {
        aud?: string;
        email?: string;
        email_verified?: string | boolean;
        name?: string;
      };

      const verified = payload.email_verified === true || payload.email_verified === 'true';
      if (payload.aud !== clientId || !payload.email || !verified) {
        res.status(401).json({
          success: false,
          error: 'Google token verification failed (audience or email mismatch).',
        });
        return;
      }

      const normalizedEmail = payload.email.trim().toLowerCase();
      let user = await repository.findUserByEmail(normalizedEmail);
      if (!user) {
        user = {
          id: crypto.randomUUID(),
          name: payload.name?.trim() || normalizedEmail.split('@')[0],
          email: normalizedEmail,
          passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
          isDemo: false,
          createdAt: new Date().toISOString(),
        };
        await repository.createUser(user);
      }

      const token = signSessionToken(user);
      res.json({
        success: true,
        data: {
          user: toPublicUser(user),
          token,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/demo', authRateLimit, async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const demoUser = await ensureDemoWorkspace();
      const token = signSessionToken(demoUser);
      res.json({
        success: true,
        data: {
          user: toPublicUser(demoUser),
          token,
          demoNotice:
            'You are exploring a clearly labeled Demo Workspace with sample multi-agent event blueprints. Creating a new event runs live AI agents when GEMINI_API_KEY is configured.',
        },
      });
    } catch (err) {
      next(err);
    }
  });

  const passwordResetTokens = new Map<string, { code: string; expiresAt: number }>();

  app.post('/api/auth/forgot-password', authRateLimit, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
        return;
      }

      const user = await repository.findUserByEmail(email);
      if (!user) {
        res.status(404).json({
          success: false,
          error: 'No account found with that email address.',
        });
        return;
      }

      const code = String(crypto.randomInt(100000, 999999));
      passwordResetTokens.set(email, {
        code,
        expiresAt: Date.now() + 15 * 60 * 1000,
      });

      res.json({
        success: true,
        data: {
          message: 'A 6-digit reset verification code has been generated.',
          demoResetCode: code,
          expiresInMinutes: 15,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/reset-password', authRateLimit, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

      if (!email || !code || newPassword.length < 8) {
        res.status(400).json({
          success: false,
          error: 'Email, 6-digit code, and a new password (min 8 characters) are required.',
        });
        return;
      }

      const record = passwordResetTokens.get(email);
      if (!record || record.code !== code || Date.now() > record.expiresAt) {
        res.status(400).json({
          success: false,
          error: 'Invalid or expired reset code. Please request a new one.',
        });
        return;
      }

      const updated = await repository.updateUserPassword(email, hashPassword(newPassword));
      if (!updated) {
        res.status(404).json({ success: false, error: 'Account not found.' });
        return;
      }

      passwordResetTokens.delete(email);
      res.json({
        success: true,
        data: { reset: true, message: 'Password updated. You can now sign in.' },
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    if (req.rawToken) {
      revokeSessionToken(req.rawToken);
    }
    res.json({ success: true, data: { loggedOut: true } });
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = await repository.findUserById(req.user!.sub);
      if (!user) {
        res.status(401).json({ success: false, error: 'Account not found.' });
        return;
      }
      res.json({ success: true, data: { user: toPublicUser(user) } });
    } catch (err) {
      next(err);
    }
  });

  // ===========================================================================
  // EVENTS ROUTES (Protected + User-Scoped Ownership)
  // ===========================================================================
  app.get('/api/events', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.sub;
      const [events, latestPlans] = await Promise.all([
        repository.listEventsByUser(userId),
        repository.listLatestPlansByUser(userId),
      ]);

      const planByEventId = new Map(latestPlans.map((p) => [p.eventId, p]));

      const enriched = await Promise.all(
        events.map(async (event) => {
          const plan = planByEventId.get(event.id) ?? null;
          const checklist = await repository.listChecklistByEvent(event.id, userId);
          const completedTasks = checklist.filter((t) => t.completed).length;
          return {
            ...event,
            latestPlanSummary: plan
              ? {
                  id: plan.id,
                  version: plan.version,
                  validationStatus: plan.validationStatus,
                  reviewCount: plan.reviewCount,
                  totalAllocated: plan.workhorseOutput.totalAllocated,
                  totalEstimated: plan.workhorseOutput.totalEstimated,
                  riskCount: plan.riskAnalysis.risks.length,
                  isDemoData: plan.isDemoData,
                  generatedAt: plan.generatedAt,
                }
              : null,
            checklistProgress: {
              completed: completedTasks,
              total: checklist.length,
            },
          };
        }),
      );

      res.json({ success: true, data: { events: enriched } });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/events', requireAuth, requireFullAccount, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const parsed = createEventSchema.safeParse(req.body);
      if (!parsed.success) {
        sendValidationError(res, parsed.error.issues);
        return;
      }

      const now = new Date().toISOString();
      const event: EventRecord = {
        id: crypto.randomUUID(),
        userId: req.user!.sub,
        ...parsed.data,
        status: 'draft',
        isDemo: false,
        createdAt: now,
        updatedAt: now,
      };
      await repository.createEvent(event);

      res.status(201).json({ success: true, data: { event } });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/events/:id', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.sub;
      const eventId = String(req.params.id);
      const event = await repository.findEventById(eventId);
      if (!event || event.userId !== userId) {
        res.status(404).json({ success: false, error: 'Event not found.' });
        return;
      }

      const [plans, checklist, expenses] = await Promise.all([
        repository.listPlansByEvent(eventId, userId),
        repository.listChecklistByEvent(eventId, userId),
        repository.listExpensesByEvent(eventId, userId),
      ]);

      const activeJob = getLatestJobForEvent(eventId, userId);

      res.json({
        success: true,
        data: {
          event,
          plan: plans[0] ?? null,
          planHistory: plans.map((p) => ({
            id: p.id,
            version: p.version,
            validationStatus: p.validationStatus,
            reviewCount: p.reviewCount,
            provider: p.provider,
            model: p.model,
            isDemoData: p.isDemoData,
            generatedAt: p.generatedAt,
          })),
          checklist,
          expenses,
          activeJob,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/events/:id', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.sub;
      const eventId = String(req.params.id);
      const existing = await repository.findEventById(eventId);
      if (!existing || existing.userId !== userId) {
        res.status(404).json({ success: false, error: 'Event not found.' });
        return;
      }

      const parsed = updateEventSchema.safeParse(req.body);
      if (!parsed.success) {
        sendValidationError(res, parsed.error.issues);
        return;
      }

      const mergedPreferences = parsed.data.preferences
        ? { ...existing.preferences, ...parsed.data.preferences }
        : existing.preferences;

      const updated = await repository.updateEvent(eventId, userId, {
        ...parsed.data,
        preferences: mergedPreferences,
      });

      res.json({ success: true, data: { event: updated } });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/events/:id', requireAuth, requireFullAccount, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.sub;
      const eventId = String(req.params.id);
      const deleted = await repository.deleteEvent(eventId, userId);
      if (!deleted) {
        res.status(404).json({ success: false, error: 'Event not found.' });
        return;
      }
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/events/:id/duplicate', requireAuth, requireFullAccount, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.sub;
      const eventId = String(req.params.id);
      const existing = await repository.findEventById(eventId);
      if (!existing || existing.userId !== userId) {
        res.status(404).json({ success: false, error: 'Event not found.' });
        return;
      }

      const now = new Date().toISOString();
      const suffix = ' (Copy)';
      const baseName = existing.eventName.slice(0, Math.max(1, 120 - suffix.length));
      const cloned: EventRecord = {
        ...existing,
        id: crypto.randomUUID(),
        eventName: `${baseName}${suffix}`,
        status: 'draft',
        isDemo: false,
        preferences: {
          ...existing.preferences,
          spendingPriorities: [...existing.preferences.spendingPriorities],
        },
        createdAt: now,
        updatedAt: now,
      };
      await repository.createEvent(cloned);
      res.status(201).json({ success: true, data: { event: cloned } });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/events/:id/export', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.sub;
      const eventId = String(req.params.id);
      const event = await repository.findEventById(eventId);
      if (!event || event.userId !== userId) {
        res.status(404).json({ success: false, error: 'Event not found.' });
        return;
      }
      const [plan, checklist, expenses] = await Promise.all([
        repository.getLatestPlanForEvent(eventId, userId),
        repository.listChecklistByEvent(eventId, userId),
        repository.listExpensesByEvent(eventId, userId),
      ]);

      res.json({
        success: true,
        data: {
          exportedAt: new Date().toISOString(),
          event,
          plan,
          checklist,
          expenses,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // ===========================================================================
  // AI MULTI-AGENT ORCHESTRATION ROUTES
  // ===========================================================================
  app.post('/api/ai/generate-plan', requireAuth, requireFullAccount, aiRateLimit, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const parsed = aiEventRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        sendValidationError(res, parsed.error.issues);
        return;
      }
      const event = await repository.findEventById(parsed.data.eventId);
      if (!event || event.userId !== req.user!.sub) {
        res.status(404).json({ success: false, error: 'Event not found.' });
        return;
      }

      const job = startEventOrchestration(event);
      res.status(202).json({ success: true, data: { job } });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/ai/regenerate-plan', requireAuth, requireFullAccount, aiRateLimit, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const parsed = aiEventRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        sendValidationError(res, parsed.error.issues);
        return;
      }
      const event = await repository.findEventById(parsed.data.eventId);
      if (!event || event.userId !== req.user!.sub) {
        res.status(404).json({ success: false, error: 'Event not found.' });
        return;
      }

      const job = startEventOrchestration(event);
      res.status(202).json({ success: true, data: { job } });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/ai/review-plan', requireAuth, requireFullAccount, aiRateLimit, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const parsed = aiEventRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        sendValidationError(res, parsed.error.issues);
        return;
      }
      const userId = req.user!.sub;
      const event = await repository.findEventById(parsed.data.eventId);
      if (!event || event.userId !== userId) {
        res.status(404).json({ success: false, error: 'Event not found.' });
        return;
      }
      const latestPlan = await repository.getLatestPlanForEvent(event.id, userId);
      if (!latestPlan) {
        res.status(400).json({ success: false, error: 'Generate an initial event plan before requesting a review.' });
        return;
      }

      const updatedPlan = await runStandalonePlanReview(event, latestPlan);
      res.json({ success: true, data: { plan: updatedPlan } });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/ai/jobs/:jobId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const job = getOrchestrationJob(String(req.params.jobId));
    if (!job || job.userId !== req.user!.sub) {
      res.status(404).json({ success: false, error: 'Orchestration job not found.' });
      return;
    }
    res.json({ success: true, data: { job } });
  });

  app.get('/api/ai/jobs/:jobId/stream', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const jobId = String(req.params.jobId);
    const job = getOrchestrationJob(jobId);
    if (!job || job.userId !== req.user!.sub) {
      res.status(404).json({ success: false, error: 'Orchestration job not found.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const sendEvent = (payload: OrchestrationJobState) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    sendEvent(job);
    if (job.status === 'completed' || job.status === 'failed') {
      res.end();
      return;
    }

    const listener = (updated: OrchestrationJobState) => {
      sendEvent(updated);
      if (updated.status === 'completed' || updated.status === 'failed') {
        orchestrationEmitter.off(`job:${jobId}`, listener);
        res.end();
      }
    };

    orchestrationEmitter.on(`job:${jobId}`, listener);

    const heartbeat = setInterval(() => {
      res.write(': heartbeat\n\n');
    }, 15_000);

    req.on('close', () => {
      clearInterval(heartbeat);
      orchestrationEmitter.off(`job:${jobId}`, listener);
    });
  });

  // ===========================================================================
  // CHECKLIST ROUTES
  // ===========================================================================
  app.post('/api/checklist', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const parsed = createChecklistSchema.safeParse(req.body);
      if (!parsed.success) {
        sendValidationError(res, parsed.error.issues);
        return;
      }
      const userId = req.user!.sub;
      const event = await repository.findEventById(parsed.data.eventId);
      if (!event || event.userId !== userId) {
        res.status(404).json({ success: false, error: 'Event not found.' });
        return;
      }

      const now = new Date().toISOString();
      const task: ChecklistTaskRecord = {
        id: crypto.randomUUID(),
        userId,
        ...parsed.data,
        createdAt: now,
        updatedAt: now,
      };
      await repository.createChecklistTask(task);
      res.status(201).json({ success: true, data: { task } });
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/checklist/:id', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const parsed = updateChecklistSchema.safeParse(req.body);
      if (!parsed.success) {
        sendValidationError(res, parsed.error.issues);
        return;
      }
      const updated = await repository.updateChecklistTask(
        String(req.params.id),
        req.user!.sub,
        parsed.data,
      );
      if (!updated) {
        res.status(404).json({ success: false, error: 'Checklist task not found.' });
        return;
      }
      res.json({ success: true, data: { task: updated } });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/checklist/:id', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const deleted = await repository.deleteChecklistTask(String(req.params.id), req.user!.sub);
      if (!deleted) {
        res.status(404).json({ success: false, error: 'Checklist task not found.' });
        return;
      }
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  });

  // ===========================================================================
  // BUDGET & EXPENSE TRACKING ROUTES
  // ===========================================================================
  app.post('/api/budget/expenses', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const parsed = createExpenseSchema.safeParse(req.body);
      if (!parsed.success) {
        sendValidationError(res, parsed.error.issues);
        return;
      }
      const userId = req.user!.sub;
      const event = await repository.findEventById(parsed.data.eventId);
      if (!event || event.userId !== userId) {
        res.status(404).json({ success: false, error: 'Event not found.' });
        return;
      }

      const expense: BudgetExpenseRecord = {
        id: crypto.randomUUID(),
        userId,
        ...parsed.data,
        createdAt: new Date().toISOString(),
      };
      await repository.createExpense(expense);
      res.status(201).json({ success: true, data: { expense } });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/budget/:eventId', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.sub;
      const eventId = String(req.params.eventId);
      const event = await repository.findEventById(eventId);
      if (!event || event.userId !== userId) {
        res.status(404).json({ success: false, error: 'Event not found.' });
        return;
      }
      const [plan, expenses] = await Promise.all([
        repository.getLatestPlanForEvent(eventId, userId),
        repository.listExpensesByEvent(eventId, userId),
      ]);

      const totalActualSpent = expenses.reduce((acc, e) => acc + e.amount, 0);
      res.json({
        success: true,
        data: {
          totalBudget: event.totalBudget,
          currency: event.preferences.currency,
          breakdown: plan?.budgetBreakdown ?? [],
          expenses,
          totalActualSpent,
          remainingActualBudget: Math.round((event.totalBudget - totalActualSpent) * 100) / 100,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/budget/expenses/:id', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const parsed = updateExpenseSchema.safeParse(req.body);
      if (!parsed.success) {
        sendValidationError(res, parsed.error.issues);
        return;
      }
      const updated = await repository.updateExpense(String(req.params.id), req.user!.sub, parsed.data);
      if (!updated) {
        res.status(404).json({ success: false, error: 'Expense not found.' });
        return;
      }
      res.json({ success: true, data: { expense: updated } });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/budget/expenses/:id', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const deleted = await repository.deleteExpense(String(req.params.id), req.user!.sub);
      if (!deleted) {
        res.status(404).json({ success: false, error: 'Expense not found.' });
        return;
      }
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  });

  // Centralized API Error Handler
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AIProviderError) {
      res.status(err.statusCode).json({
        success: false,
        error: err.message,
        code: err.code,
      });
      return;
    }
    console.error('[API Error]', err);
    res.status(500).json({
      success: false,
      error: 'An unexpected server error occurred. Please try again.',
    });
  });

  // ===========================================================================
  // VITE DEV MIDDLEWARE OR PRODUCTION STATIC BUNDLE (skipped on Vercel)
  // ===========================================================================
  if (!process.env.VERCEL) {
    const isProd = process.env.NODE_ENV === 'production';
    const distDir = path.resolve(process.cwd(), 'dist');

    if (!isProd || !fs.existsSync(distDir)) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}

if (!process.env.VERCEL) {
  createApp()
    .then((app) => {
      const PORT = Number(process.env.PORT) || 3000;
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`[NEXORA] Server listening on http://0.0.0.0:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('[NEXORA] Fatal startup error:', err);
      process.exit(1);
    });
}
