import mongoose, { Schema, type Model } from 'mongoose';

const UserSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    isDemo: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);

const EventSchema = new Schema(
  {
    _id: { type: String, required: true },
    userId: { type: String, required: true, index: true },
    eventName: { type: String, required: true, trim: true },
    eventType: { type: String, required: true },
    eventDate: { type: String, required: true, index: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    guestCount: { type: Number, required: true, min: 1 },
    location: { type: String, required: true },
    eventFormat: { type: String, required: true },
    totalBudget: { type: Number, required: true, min: 1 },
    preferences: { type: Schema.Types.Mixed, required: true },
    status: { type: String, required: true, default: 'draft' },
    isDemo: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false },
);
EventSchema.index({ userId: 1, createdAt: -1 });

const EventPlanSchema = new Schema(
  {
    _id: { type: String, required: true },
    eventId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    version: { type: Number, required: true, default: 1 },
    provider: { type: String, required: true },
    model: { type: String, required: true },
    isDemoData: { type: Boolean, default: false },
    mastermindOutput: { type: Schema.Types.Mixed, required: true },
    workhorseOutput: { type: Schema.Types.Mixed, required: true },
    devilsAdvocateOutput: { type: Schema.Types.Mixed, required: true },
    schedule: { type: Schema.Types.Mixed, required: true },
    budgetBreakdown: { type: Schema.Types.Mixed, required: true },
    riskAnalysis: { type: Schema.Types.Mixed, required: true },
    revisionHistory: { type: Schema.Types.Mixed, required: true },
    validationStatus: { type: String, required: true },
    reviewCount: { type: Number, required: true },
    generatedAt: { type: String, required: true },
  },
  { versionKey: false },
);
EventPlanSchema.index({ eventId: 1, version: -1 });

const ChecklistTaskSchema = new Schema(
  {
    _id: { type: String, required: true },
    eventId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    priority: { type: String, required: true },
    dueDate: { type: String, required: true },
    completed: { type: Boolean, default: false },
    assignedRole: { type: String, required: true },
    category: { type: String, default: 'Operations' },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false },
);
ChecklistTaskSchema.index({ eventId: 1, userId: 1 });

const BudgetExpenseSchema = new Schema(
  {
    _id: { type: String, required: true },
    eventId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    category: { type: String, required: true },
    title: { type: String, required: true },
    amount: { type: Number, required: true, min: 0.01 },
    vendor: { type: String, default: '' },
    date: { type: String, required: true },
    notes: { type: String, default: '' },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);
BudgetExpenseSchema.index({ eventId: 1, userId: 1 });

function getOrCreateModel<T>(name: string, schema: Schema): Model<T> {
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema);
}

export const UserModel = getOrCreateModel('User', UserSchema);
export const EventModel = getOrCreateModel('Event', EventSchema);
export const EventPlanModel = getOrCreateModel('EventPlan', EventPlanSchema);
export const ChecklistTaskModel = getOrCreateModel('ChecklistTask', ChecklistTaskSchema);
export const BudgetExpenseModel = getOrCreateModel('BudgetExpense', BudgetExpenseSchema);
