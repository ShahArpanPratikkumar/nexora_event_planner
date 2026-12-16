import type {
  BudgetCategory,
  BudgetExpenseRecord,
  ChecklistTaskRecord,
  EventPlanRecord,
  EventPreferences,
  EventRecord,
  OrchestrationJobState,
  PriorityLevel,
  PublicUser,
  ValidationStatus,
} from '../../lib/types';

// Strictly in-memory session token (never persisted to localStorage/sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;
  public readonly fieldErrors?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    code?: string,
    fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const res = await fetch(path, { ...init, headers });
  let body: { success?: boolean; data?: T; error?: string; code?: string; fieldErrors?: Record<string, string> } = {};
  try {
    body = await res.json();
  } catch {
    throw new ApiError('Server returned an unreadable response.', res.status);
  }

  if (!res.ok || !body.success) {
    throw new ApiError(
      body.error || `Request failed with status ${res.status}`,
      res.status,
      body.code,
      body.fieldErrors,
    );
  }
  return body.data as T;
}

export interface EnrichedEvent extends EventRecord {
  latestPlanSummary: {
    id: string;
    version: number;
    validationStatus: ValidationStatus;
    reviewCount: number;
    totalAllocated: number;
    totalEstimated: number;
    riskCount: number;
    isDemoData: boolean;
    generatedAt: string;
  } | null;
  checklistProgress: {
    completed: number;
    total: number;
  };
}

export interface EventDetailResponse {
  event: EventRecord;
  plan: EventPlanRecord | null;
  planHistory: Array<{
    id: string;
    version: number;
    validationStatus: ValidationStatus;
    reviewCount: number;
    provider: string;
    model: string;
    isDemoData: boolean;
    generatedAt: string;
  }>;
  checklist: ChecklistTaskRecord[];
  expenses: BudgetExpenseRecord[];
  activeJob: OrchestrationJobState | null;
}

export interface SystemStatus {
  aiConfigured: boolean;
  provider: string;
  model: string;
  dbMode: 'mongodb' | 'local';
  googleAuthConfigured: boolean;
  googleClientId: string | null;
}

export const api = {
  getSystemStatus(): Promise<SystemStatus> {
    return request<SystemStatus>('/api/system/status');
  },

  register(payload: { name: string; email: string; password: string }) {
    return request<{ user: PublicUser; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<{ user: PublicUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  loginWithGoogle(credential: string) {
    return request<{ user: PublicUser; token: string }>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    });
  },

  enterDemoMode() {
    return request<{ user: PublicUser; token: string; demoNotice: string }>('/api/auth/demo', {
      method: 'POST',
    });
  },

  logout() {
    return request<{ loggedOut: boolean }>('/api/auth/logout', { method: 'POST' });
  },

  forgotPassword(email: string) {
    return request<{ message: string; demoResetCode: string; expiresInMinutes: number }>(
      '/api/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      },
    );
  },

  resetPassword(payload: { email: string; code: string; newPassword: string }) {
    return request<{ reset: boolean; message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getEvents() {
    return request<{ events: EnrichedEvent[] }>('/api/events');
  },

  createEvent(payload: {
    eventName: string;
    eventType: EventRecord['eventType'];
    eventDate: string;
    startTime: string;
    endTime: string;
    guestCount: number;
    location: string;
    eventFormat: EventRecord['eventFormat'];
    totalBudget: number;
    preferences: EventPreferences;
  }) {
    return request<{ event: EventRecord }>('/api/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getEventDetail(eventId: string) {
    return request<EventDetailResponse>(`/api/events/${encodeURIComponent(eventId)}`);
  },

  updateEvent(eventId: string, payload: Partial<EventRecord>) {
    return request<{ event: EventRecord }>(`/api/events/${encodeURIComponent(eventId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteEvent(eventId: string) {
    return request<{ deleted: boolean }>(`/api/events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
    });
  },

  duplicateEvent(eventId: string) {
    return request<{ event: EventRecord }>(`/api/events/${encodeURIComponent(eventId)}/duplicate`, {
      method: 'POST',
    });
  },

  exportEvent(eventId: string) {
    return request<{
      exportedAt: string;
      event: EventRecord;
      plan: EventPlanRecord | null;
      checklist: ChecklistTaskRecord[];
      expenses: BudgetExpenseRecord[];
    }>(`/api/events/${encodeURIComponent(eventId)}/export`);
  },

  generatePlan(eventId: string) {
    return request<{ job: OrchestrationJobState }>('/api/ai/generate-plan', {
      method: 'POST',
      body: JSON.stringify({ eventId }),
    });
  },

  regeneratePlan(eventId: string) {
    return request<{ job: OrchestrationJobState }>('/api/ai/regenerate-plan', {
      method: 'POST',
      body: JSON.stringify({ eventId }),
    });
  },

  reviewPlan(eventId: string) {
    return request<{ plan: EventPlanRecord }>('/api/ai/review-plan', {
      method: 'POST',
      body: JSON.stringify({ eventId }),
    });
  },

  getJob(jobId: string) {
    return request<{ job: OrchestrationJobState }>(`/api/ai/jobs/${encodeURIComponent(jobId)}`);
  },

  createChecklistTask(payload: {
    eventId: string;
    title: string;
    description: string;
    priority: PriorityLevel;
    dueDate: string;
    assignedRole: string;
    category: string;
  }) {
    return request<{ task: ChecklistTaskRecord }>('/api/checklist', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateChecklistTask(
    taskId: string,
    payload: Partial<Pick<ChecklistTaskRecord, 'title' | 'description' | 'priority' | 'dueDate' | 'assignedRole' | 'category' | 'completed'>>,
  ) {
    return request<{ task: ChecklistTaskRecord }>(`/api/checklist/${encodeURIComponent(taskId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteChecklistTask(taskId: string) {
    return request<{ deleted: boolean }>(`/api/checklist/${encodeURIComponent(taskId)}`, {
      method: 'DELETE',
    });
  },

  createExpense(payload: {
    eventId: string;
    category: BudgetCategory;
    title: string;
    amount: number;
    vendor: string;
    date: string;
    notes: string;
  }) {
    return request<{ expense: BudgetExpenseRecord }>('/api/budget/expenses', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateExpense(
    expenseId: string,
    payload: Partial<Pick<BudgetExpenseRecord, 'category' | 'title' | 'amount' | 'vendor' | 'date' | 'notes'>>,
  ) {
    return request<{ expense: BudgetExpenseRecord }>(`/api/budget/expenses/${encodeURIComponent(expenseId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteExpense(expenseId: string) {
    return request<{ deleted: boolean }>(`/api/budget/expenses/${encodeURIComponent(expenseId)}`, {
      method: 'DELETE',
    });
  },
};

/**
 * Connects to the real backend SSE stream for live agent status updates,
 * with automatic fallback polling if EventSource drops.
 */
export function subscribeToOrchestrationJob(
  jobId: string,
  onUpdate: (job: OrchestrationJobState) => void,
  onError?: (err: Error) => void,
): () => void {
  let closed = false;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let source: EventSource | null = null;

  const stopPolling = () => {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  };

  const startPolling = () => {
    if (pollTimer || closed) return;
    pollTimer = setInterval(async () => {
      if (closed) return;
      try {
        const { job } = await api.getJob(jobId);
        onUpdate(job);
        if (job.status === 'completed' || job.status === 'failed') {
          stopPolling();
        }
      } catch (err) {
        stopPolling();
        onError?.(err instanceof Error ? err : new Error('Lost connection to orchestration job'));
      }
    }, 1800);
  };

  const tokenParam = authToken ? `?token=${encodeURIComponent(authToken)}` : '';
  try {
    source = new EventSource(`/api/ai/jobs/${encodeURIComponent(jobId)}/stream${tokenParam}`);
    source.onmessage = (ev) => {
      if (closed) return;
      try {
        const job = JSON.parse(ev.data) as OrchestrationJobState;
        onUpdate(job);
        if (job.status === 'completed' || job.status === 'failed') {
          source?.close();
          stopPolling();
        }
      } catch {
        // ignore malformed heartbeat frames
      }
    };
    source.onerror = () => {
      source?.close();
      if (!closed) {
        startPolling();
      }
    };
  } catch {
    startPolling();
  }

  return () => {
    closed = true;
    source?.close();
    stopPolling();
  };
}
