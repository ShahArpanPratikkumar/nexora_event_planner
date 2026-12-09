export const EVENT_TYPES = [
  'College Fest',
  'Workshop',
  'Birthday Party',
  'Wedding',
  'Corporate Event',
  'Hackathon',
  'Conference',
  'Other',
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_FORMATS = ['Indoor', 'Outdoor', 'Hybrid'] as const;
export type EventFormat = (typeof EVENT_FORMATS)[number];

export const BUDGET_FLEXIBILITIES = ['Strict', 'Moderate', 'Flexible'] as const;
export type BudgetFlexibility = (typeof BUDGET_FLEXIBILITIES)[number];

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export const BUDGET_CATEGORIES = [
  'Venue',
  'Food & Catering',
  'Decoration',
  'Entertainment',
  'Marketing',
  'Equipment',
  'Transportation',
  'Emergency Reserve',
  'Miscellaneous',
] as const;

export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number];

export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'] as const;
export type PriorityLevel = (typeof PRIORITIES)[number];

export const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'] as const;
export type RiskSeverity = (typeof SEVERITIES)[number];

export const VALIDATION_STATUSES = [
  'Approved',
  'Approved with warnings',
  'Needs attention',
] as const;

export type ValidationStatus = (typeof VALIDATION_STATUSES)[number];

export const AGENT_STATUSES = [
  'Waiting',
  'Analyzing',
  'Working',
  'Reviewing',
  'Fixing',
  'Completed',
  'Failed',
] as const;

export type AgentStatusType = (typeof AGENT_STATUSES)[number];

export type AgentRoleKey = 'mastermind' | 'workhorse' | 'devilsAdvocate';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface EventPreferences {
  theme: string;
  foodRequirements: string;
  decorationPreferences: string;
  entertainmentRequirements: string;
  specialInstructions: string;
  budgetFlexibility: BudgetFlexibility;
  spendingPriorities: string[];
  currency: CurrencyCode;
}

export interface EventRecord {
  id: string;
  userId: string;
  eventName: string;
  eventType: EventType;
  eventDate: string;
  startTime: string;
  endTime: string;
  guestCount: number;
  location: string;
  eventFormat: EventFormat;
  totalBudget: number;
  preferences: EventPreferences;
  status: 'draft' | 'planning' | 'planned' | 'failed';
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleItem {
  id: string;
  startTime: string;
  endTime: string;
  taskName: string;
  description: string;
  priority: PriorityLevel;
  responsibleRole: string;
  durationMinutes: number;
  dependencies: string[];
  status: 'Pending' | 'In Progress' | 'Completed';
  hasConflict?: boolean;
  conflictReason?: string;
}

export interface MastermindOutput {
  eventStrategy: string;
  keyObjectives: string[];
  taskBreakdown: Array<{
    phase: string;
    tasks: string[];
    ownerRole: string;
    priority: PriorityLevel;
  }>;
  timeline: ScheduleItem[];
  essentialResources: string[];
  responsibilities: Array<{
    role: string;
    scope: string;
  }>;
}

export interface BudgetCategoryItem {
  category: BudgetCategory;
  allocatedAmount: number;
  estimatedAmount: number;
  percentage: number;
  notes: string;
}

export interface WorkhorseOutput {
  summary: string;
  totalBudget: number;
  totalAllocated: number;
  totalEstimated: number;
  remainingBudget: number;
  estimatedCostPerGuest: number;
  budgetBreakdown: BudgetCategoryItem[];
  checklist: Array<{
    title: string;
    description: string;
    priority: PriorityLevel;
    dueDate: string;
    assignedRole: string;
    category: string;
  }>;
  resourceRequirements: Array<{
    item: string;
    quantity: string;
    category: string;
    estimatedCost: number;
  }>;
  mathAdjustments?: string[];
}

export interface RiskItem {
  id: string;
  title: string;
  description: string;
  severity: RiskSeverity;
  potentialImpact: string;
  recommendedSolution: string;
  responsibleAgent: 'mastermind' | 'workhorse' | 'both';
  resolved?: boolean;
  resolutionNote?: string;
}

export interface DevilsAdvocateOutput {
  overallAssessment: string;
  passedValidation: boolean;
  recommendedStatus: ValidationStatus;
  scheduleIssues: string[];
  budgetIssues: string[];
  missingTasks: string[];
  risks: RiskItem[];
  correctionInstructions: {
    forMastermind: string[];
    forWorkhorse: string[];
  };
}

export interface RevisionRoundRecord {
  round: number;
  timestamp: string;
  triggeredByIssues: string[];
  mastermindRevised: boolean;
  workhorseRevised: boolean;
  resolvedIssues: string[];
  remainingIssues: string[];
  summary: string;
}

export interface EventPlanRecord {
  id: string;
  eventId: string;
  userId: string;
  version: number;
  provider: string;
  model: string;
  isDemoData: boolean;
  mastermindOutput: MastermindOutput;
  workhorseOutput: WorkhorseOutput;
  devilsAdvocateOutput: DevilsAdvocateOutput;
  schedule: ScheduleItem[];
  budgetBreakdown: BudgetCategoryItem[];
  riskAnalysis: {
    summary: string;
    risks: RiskItem[];
    fixedIssues: string[];
    unresolvedIssues: string[];
    programmaticScheduleWarnings: string[];
    programmaticBudgetNotes: string[];
  };
  revisionHistory: RevisionRoundRecord[];
  validationStatus: ValidationStatus;
  reviewCount: number;
  generatedAt: string;
}

export interface ChecklistTaskRecord {
  id: string;
  eventId: string;
  userId: string;
  title: string;
  description: string;
  priority: PriorityLevel;
  dueDate: string;
  completed: boolean;
  assignedRole: string;
  category: string;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetExpenseRecord {
  id: string;
  eventId: string;
  userId: string;
  category: BudgetCategory;
  title: string;
  amount: number;
  vendor: string;
  date: string;
  notes: string;
  createdAt: string;
}

export interface AgentNodeState {
  role: AgentRoleKey;
  name: string;
  subtitle: string;
  status: AgentStatusType;
  currentTask: string;
  completedTasks: string[];
  outputSummary: string;
  updatedAt: string;
}

export interface OrchestrationJobState {
  jobId: string;
  eventId: string;
  userId: string;
  status: 'running' | 'completed' | 'failed';
  activeAgent: AgentRoleKey | null;
  round: number;
  maxRounds: number;
  agents: Record<AgentRoleKey, AgentNodeState>;
  reviewFeedback: string[];
  correctionStatus: string;
  logs: Array<{
    timestamp: string;
    agent: AgentRoleKey | 'orchestrator';
    message: string;
    level: 'info' | 'warning' | 'success' | 'error';
  }>;
  planId?: string;
  validationStatus?: ValidationStatus;
  error?: string;
  startedAt: string;
  completedAt?: string;
}
