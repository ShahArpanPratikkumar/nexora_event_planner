import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import {
  BudgetExpenseModel,
  ChecklistTaskModel,
  EventModel,
  EventPlanModel,
  UserModel,
} from './models.ts';
import type {
  BudgetExpenseRecord,
  ChecklistTaskRecord,
  EventPlanRecord,
  EventRecord,
  UserRecord,
} from '../types.ts';

interface LocalStoreData {
  users: UserRecord[];
  events: EventRecord[];
  plans: EventPlanRecord[];
  checklist: ChecklistTaskRecord[];
  expenses: BudgetExpenseRecord[];
}

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', '.data')
  : path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

let dbMode: 'mongodb' | 'local' = 'local';
let initialized = false;

function ensureLocalStore(): LocalStoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const empty: LocalStoreData = {
      users: [],
      events: [],
      plans: [],
      checklist: [],
      expenses: [],
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(empty, null, 2), 'utf8');
    return empty;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
      plans: Array.isArray(parsed.plans) ? parsed.plans : [],
      checklist: Array.isArray(parsed.checklist) ? parsed.checklist : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
    };
  } catch {
    return { users: [], events: [], plans: [], checklist: [], expenses: [] };
  }
}

function writeLocalStore(data: LocalStoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function stripMongoId<T extends { id: string }>(doc: Record<string, unknown> | null): T | null {
  if (!doc) return null;
  const { _id, ...rest } = doc;
  return { ...rest, id: String(_id) } as T;
}

export async function initDatabase(): Promise<'mongodb' | 'local'> {
  if (initialized) return dbMode;
  const mongoUri = process.env.MONGODB_URI?.trim();
  if (mongoUri && (mongoUri.startsWith('mongodb://') || mongoUri.startsWith('mongodb+srv://'))) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
      dbMode = 'mongodb';
      initialized = true;
      console.log('[DB] Connected to MongoDB Atlas via Mongoose');
      return dbMode;
    } catch (err) {
      console.warn(
        '[DB] MongoDB connection unavailable, using persistent local JSON store (.data/store.json):',
        err instanceof Error ? err.message : String(err),
      );
    }
  }
  ensureLocalStore();
  dbMode = 'local';
  initialized = true;
  console.log('[DB] Using persistent local JSON store (.data/store.json). Set MONGODB_URI to use MongoDB Atlas.');
  return dbMode;
}

export function getDatabaseMode(): 'mongodb' | 'local' {
  return dbMode;
}

export const repository = {
  // Users
  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (dbMode === 'mongodb') {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      return stripMongoId<UserRecord>(doc as Record<string, unknown> | null);
    }
    const store = ensureLocalStore();
    return store.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  },

  async findUserById(id: string): Promise<UserRecord | null> {
    if (dbMode === 'mongodb') {
      const doc = await UserModel.findById(id).lean();
      return stripMongoId<UserRecord>(doc as Record<string, unknown> | null);
    }
    const store = ensureLocalStore();
    return store.users.find((u) => u.id === id) ?? null;
  },

  async createUser(user: UserRecord): Promise<UserRecord> {
    if (dbMode === 'mongodb') {
      const { id, ...rest } = user;
      await UserModel.create({ _id: id, ...rest });
      return user;
    }
    const store = ensureLocalStore();
    store.users.push(user);
    writeLocalStore(store);
    return user;
  },

  async updateUserPassword(email: string, passwordHash: string): Promise<boolean> {
    const normalized = email.trim().toLowerCase();
    if (dbMode === 'mongodb') {
      const res = await UserModel.updateOne({ email: normalized }, { $set: { passwordHash } });
      return res.matchedCount > 0;
    }
    const store = ensureLocalStore();
    const user = store.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) return false;
    user.passwordHash = passwordHash;
    writeLocalStore(store);
    return true;
  },

  // Events
  async listEventsByUser(userId: string): Promise<EventRecord[]> {
    if (dbMode === 'mongodb') {
      const docs = await EventModel.find({ userId }).sort({ createdAt: -1 }).lean();
      return docs
        .map((d) => stripMongoId<EventRecord>(d as Record<string, unknown>))
        .filter((d): d is EventRecord => d !== null);
    }
    const store = ensureLocalStore();
    return store.events
      .filter((e) => e.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async findEventById(id: string): Promise<EventRecord | null> {
    if (dbMode === 'mongodb') {
      const doc = await EventModel.findById(id).lean();
      return stripMongoId<EventRecord>(doc as Record<string, unknown> | null);
    }
    const store = ensureLocalStore();
    return store.events.find((e) => e.id === id) ?? null;
  },

  async createEvent(event: EventRecord): Promise<EventRecord> {
    if (dbMode === 'mongodb') {
      const { id, ...rest } = event;
      await EventModel.create({ _id: id, ...rest });
      return event;
    }
    const store = ensureLocalStore();
    store.events.push(event);
    writeLocalStore(store);
    return event;
  },

  async updateEvent(id: string, userId: string, patch: Partial<EventRecord>): Promise<EventRecord | null> {
    const now = new Date().toISOString();
    if (dbMode === 'mongodb') {
      const doc = await EventModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: { ...patch, updatedAt: now } },
        { new: true },
      ).lean();
      return stripMongoId<EventRecord>(doc as Record<string, unknown> | null);
    }
    const store = ensureLocalStore();
    const idx = store.events.findIndex((e) => e.id === id && e.userId === userId);
    if (idx === -1) return null;
    store.events[idx] = { ...store.events[idx], ...patch, updatedAt: now };
    writeLocalStore(store);
    return store.events[idx];
  },

  async deleteEvent(id: string, userId: string): Promise<boolean> {
    if (dbMode === 'mongodb') {
      const res = await EventModel.deleteOne({ _id: id, userId });
      if (res.deletedCount === 0) return false;
      await Promise.all([
        EventPlanModel.deleteMany({ eventId: id, userId }),
        ChecklistTaskModel.deleteMany({ eventId: id, userId }),
        BudgetExpenseModel.deleteMany({ eventId: id, userId }),
      ]);
      return true;
    }
    const store = ensureLocalStore();
    const before = store.events.length;
    store.events = store.events.filter((e) => !(e.id === id && e.userId === userId));
    if (store.events.length === before) return false;
    store.plans = store.plans.filter((p) => !(p.eventId === id && p.userId === userId));
    store.checklist = store.checklist.filter((c) => !(c.eventId === id && c.userId === userId));
    store.expenses = store.expenses.filter((x) => !(x.eventId === id && x.userId === userId));
    writeLocalStore(store);
    return true;
  },

  // Event Plans (supports versioned history)
  async listPlansByEvent(eventId: string, userId: string): Promise<EventPlanRecord[]> {
    if (dbMode === 'mongodb') {
      const docs = await EventPlanModel.find({ eventId, userId }).sort({ version: -1 }).lean();
      return docs
        .map((d) => stripMongoId<EventPlanRecord>(d as Record<string, unknown>))
        .filter((d): d is EventPlanRecord => d !== null);
    }
    const store = ensureLocalStore();
    return store.plans
      .filter((p) => p.eventId === eventId && p.userId === userId)
      .sort((a, b) => b.version - a.version);
  },

  async getLatestPlanForEvent(eventId: string, userId: string): Promise<EventPlanRecord | null> {
    const plans = await this.listPlansByEvent(eventId, userId);
    return plans[0] ?? null;
  },

  async listLatestPlansByUser(userId: string): Promise<EventPlanRecord[]> {
    if (dbMode === 'mongodb') {
      const docs = await EventPlanModel.find({ userId }).sort({ generatedAt: -1 }).lean();
      const seen = new Set<string>();
      const latest: EventPlanRecord[] = [];
      for (const raw of docs) {
        const plan = stripMongoId<EventPlanRecord>(raw as Record<string, unknown>);
        if (plan && !seen.has(plan.eventId)) {
          seen.add(plan.eventId);
          latest.push(plan);
        }
      }
      return latest;
    }
    const store = ensureLocalStore();
    const sorted = store.plans
      .filter((p) => p.userId === userId)
      .sort((a, b) => b.generatedAt.localeCompare(a.generatedAt));
    const seen = new Set<string>();
    const latest: EventPlanRecord[] = [];
    for (const plan of sorted) {
      if (!seen.has(plan.eventId)) {
        seen.add(plan.eventId);
        latest.push(plan);
      }
    }
    return latest;
  },

  async savePlan(plan: EventPlanRecord): Promise<EventPlanRecord> {
    if (dbMode === 'mongodb') {
      const { id, ...rest } = plan;
      await EventPlanModel.create({ _id: id, ...rest });
      return plan;
    }
    const store = ensureLocalStore();
    store.plans.push(plan);
    writeLocalStore(store);
    return plan;
  },

  // Checklist tasks
  async listChecklistByEvent(eventId: string, userId: string): Promise<ChecklistTaskRecord[]> {
    if (dbMode === 'mongodb') {
      const docs = await ChecklistTaskModel.find({ eventId, userId }).sort({ createdAt: 1 }).lean();
      return docs
        .map((d) => stripMongoId<ChecklistTaskRecord>(d as Record<string, unknown>))
        .filter((d): d is ChecklistTaskRecord => d !== null);
    }
    const store = ensureLocalStore();
    return store.checklist
      .filter((t) => t.eventId === eventId && t.userId === userId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async replaceGeneratedChecklist(
    eventId: string,
    userId: string,
    tasks: ChecklistTaskRecord[],
  ): Promise<ChecklistTaskRecord[]> {
    if (dbMode === 'mongodb') {
      await ChecklistTaskModel.deleteMany({ eventId, userId });
      if (tasks.length > 0) {
        await ChecklistTaskModel.insertMany(tasks.map(({ id, ...rest }) => ({ _id: id, ...rest })));
      }
      return tasks;
    }
    const store = ensureLocalStore();
    store.checklist = store.checklist.filter((t) => !(t.eventId === eventId && t.userId === userId));
    store.checklist.push(...tasks);
    writeLocalStore(store);
    return tasks;
  },

  async createChecklistTask(task: ChecklistTaskRecord): Promise<ChecklistTaskRecord> {
    if (dbMode === 'mongodb') {
      const { id, ...rest } = task;
      await ChecklistTaskModel.create({ _id: id, ...rest });
      return task;
    }
    const store = ensureLocalStore();
    store.checklist.push(task);
    writeLocalStore(store);
    return task;
  },

  async updateChecklistTask(
    id: string,
    userId: string,
    patch: Partial<ChecklistTaskRecord>,
  ): Promise<ChecklistTaskRecord | null> {
    const now = new Date().toISOString();
    if (dbMode === 'mongodb') {
      const doc = await ChecklistTaskModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: { ...patch, updatedAt: now } },
        { new: true },
      ).lean();
      return stripMongoId<ChecklistTaskRecord>(doc as Record<string, unknown> | null);
    }
    const store = ensureLocalStore();
    const idx = store.checklist.findIndex((t) => t.id === id && t.userId === userId);
    if (idx === -1) return null;
    store.checklist[idx] = { ...store.checklist[idx], ...patch, updatedAt: now };
    writeLocalStore(store);
    return store.checklist[idx];
  },

  async deleteChecklistTask(id: string, userId: string): Promise<boolean> {
    if (dbMode === 'mongodb') {
      const res = await ChecklistTaskModel.deleteOne({ _id: id, userId });
      return res.deletedCount > 0;
    }
    const store = ensureLocalStore();
    const before = store.checklist.length;
    store.checklist = store.checklist.filter((t) => !(t.id === id && t.userId === userId));
    if (store.checklist.length === before) return false;
    writeLocalStore(store);
    return true;
  },

  // Budget Expenses
  async listExpensesByEvent(eventId: string, userId: string): Promise<BudgetExpenseRecord[]> {
    if (dbMode === 'mongodb') {
      const docs = await BudgetExpenseModel.find({ eventId, userId }).sort({ date: -1, createdAt: -1 }).lean();
      return docs
        .map((d) => stripMongoId<BudgetExpenseRecord>(d as Record<string, unknown>))
        .filter((d): d is BudgetExpenseRecord => d !== null);
    }
    const store = ensureLocalStore();
    return store.expenses
      .filter((x) => x.eventId === eventId && x.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createExpense(expense: BudgetExpenseRecord): Promise<BudgetExpenseRecord> {
    if (dbMode === 'mongodb') {
      const { id, ...rest } = expense;
      await BudgetExpenseModel.create({ _id: id, ...rest });
      return expense;
    }
    const store = ensureLocalStore();
    store.expenses.push(expense);
    writeLocalStore(store);
    return expense;
  },

  async updateExpense(
    id: string,
    userId: string,
    patch: Partial<BudgetExpenseRecord>,
  ): Promise<BudgetExpenseRecord | null> {
    if (dbMode === 'mongodb') {
      const doc = await BudgetExpenseModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: patch },
        { new: true },
      ).lean();
      return stripMongoId<BudgetExpenseRecord>(doc as Record<string, unknown> | null);
    }
    const store = ensureLocalStore();
    const idx = store.expenses.findIndex((x) => x.id === id && x.userId === userId);
    if (idx === -1) return null;
    store.expenses[idx] = { ...store.expenses[idx], ...patch };
    writeLocalStore(store);
    return store.expenses[idx];
  },

  async deleteExpense(id: string, userId: string): Promise<boolean> {
    if (dbMode === 'mongodb') {
      const res = await BudgetExpenseModel.deleteOne({ _id: id, userId });
      return res.deletedCount > 0;
    }
    const store = ensureLocalStore();
    const before = store.expenses.length;
    store.expenses = store.expenses.filter((x) => !(x.id === id && x.userId === userId));
    if (store.expenses.length === before) return false;
    writeLocalStore(store);
    return true;
  },
};
