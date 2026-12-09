import { Type, type Schema } from '@google/genai';
import { z } from 'zod';
import { BUDGET_CATEGORIES, PRIORITIES, SEVERITIES, VALIDATION_STATUSES } from '../types.ts';

export const scheduleItemZodSchema = z.object({
  id: z.string().min(1),
  startTime: z.string().min(4),
  endTime: z.string().min(4),
  taskName: z.string().min(2),
  description: z.string().min(2),
  priority: z.enum(PRIORITIES),
  responsibleRole: z.string().min(2),
  durationMinutes: z.number().int().positive(),
  dependencies: z.array(z.string()),
  status: z.enum(['Pending', 'In Progress', 'Completed']).default('Pending'),
});

export const mastermindZodSchema = z.object({
  eventStrategy: z.string().min(20),
  keyObjectives: z.array(z.string().min(3)).min(2),
  taskBreakdown: z
    .array(
      z.object({
        phase: z.string().min(2),
        tasks: z.array(z.string().min(2)).min(1),
        ownerRole: z.string().min(2),
        priority: z.enum(PRIORITIES),
      }),
    )
    .min(2),
  timeline: z.array(scheduleItemZodSchema).min(3),
  essentialResources: z.array(z.string().min(2)).min(2),
  responsibilities: z
    .array(
      z.object({
        role: z.string().min(2),
        scope: z.string().min(4),
      }),
    )
    .min(2),
});

export const workhorseZodSchema = z.object({
  summary: z.string().min(15),
  budgetBreakdown: z
    .array(
      z.object({
        category: z.enum(BUDGET_CATEGORIES),
        allocatedAmount: z.number().nonnegative(),
        estimatedAmount: z.number().nonnegative(),
        notes: z.string().min(2),
      }),
    )
    .min(1),
  checklist: z
    .array(
      z.object({
        title: z.string().min(2),
        description: z.string().min(2),
        priority: z.enum(PRIORITIES),
        dueDate: z.string().min(4),
        assignedRole: z.string().min(2),
        category: z.string().min(2),
      }),
    )
    .min(4),
  resourceRequirements: z
    .array(
      z.object({
        item: z.string().min(2),
        quantity: z.string().min(1),
        category: z.string().min(2),
        estimatedCost: z.number().nonnegative(),
      }),
    )
    .min(2),
});

export const devilsAdvocateZodSchema = z.object({
  overallAssessment: z.string().min(15),
  passedValidation: z.boolean(),
  recommendedStatus: z.enum(VALIDATION_STATUSES),
  scheduleIssues: z.array(z.string()),
  budgetIssues: z.array(z.string()),
  missingTasks: z.array(z.string()),
  risks: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(3),
        description: z.string().min(10),
        severity: z.enum(SEVERITIES),
        potentialImpact: z.string().min(5),
        recommendedSolution: z.string().min(5),
        responsibleAgent: z.enum(['mastermind', 'workhorse', 'both']),
      }),
    )
    .min(1),
  correctionInstructions: z.object({
    forMastermind: z.array(z.string()),
    forWorkhorse: z.array(z.string()),
  }),
});

export const mastermindResponseSchema: Schema = {
  type: Type.OBJECT,
  required: [
    'eventStrategy',
    'keyObjectives',
    'taskBreakdown',
    'timeline',
    'essentialResources',
    'responsibilities',
  ],
  properties: {
    eventStrategy: { type: Type.STRING },
    keyObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
    taskBreakdown: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['phase', 'tasks', 'ownerRole', 'priority'],
        properties: {
          phase: { type: Type.STRING },
          tasks: { type: Type.ARRAY, items: { type: Type.STRING } },
          ownerRole: { type: Type.STRING },
          priority: { type: Type.STRING, enum: [...PRIORITIES] },
        },
      },
    },
    timeline: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          'id',
          'startTime',
          'endTime',
          'taskName',
          'description',
          'priority',
          'responsibleRole',
          'durationMinutes',
          'dependencies',
          'status',
        ],
        properties: {
          id: { type: Type.STRING },
          startTime: { type: Type.STRING, description: 'HH:MM 24-hour format' },
          endTime: { type: Type.STRING, description: 'HH:MM 24-hour format' },
          taskName: { type: Type.STRING },
          description: { type: Type.STRING },
          priority: { type: Type.STRING, enum: [...PRIORITIES] },
          responsibleRole: { type: Type.STRING },
          durationMinutes: { type: Type.INTEGER },
          dependencies: { type: Type.ARRAY, items: { type: Type.STRING } },
          status: { type: Type.STRING, enum: ['Pending', 'In Progress', 'Completed'] },
        },
      },
    },
    essentialResources: { type: Type.ARRAY, items: { type: Type.STRING } },
    responsibilities: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['role', 'scope'],
        properties: {
          role: { type: Type.STRING },
          scope: { type: Type.STRING },
        },
      },
    },
  },
};

export const workhorseResponseSchema: Schema = {
  type: Type.OBJECT,
  required: ['summary', 'budgetBreakdown', 'checklist', 'resourceRequirements'],
  properties: {
    summary: { type: Type.STRING },
    budgetBreakdown: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['category', 'allocatedAmount', 'estimatedAmount', 'notes'],
        properties: {
          category: { type: Type.STRING, enum: [...BUDGET_CATEGORIES] },
          allocatedAmount: { type: Type.NUMBER },
          estimatedAmount: { type: Type.NUMBER },
          notes: { type: Type.STRING },
        },
      },
    },
    checklist: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['title', 'description', 'priority', 'dueDate', 'assignedRole', 'category'],
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          priority: { type: Type.STRING, enum: [...PRIORITIES] },
          dueDate: { type: Type.STRING, description: 'YYYY-MM-DD' },
          assignedRole: { type: Type.STRING },
          category: { type: Type.STRING },
        },
      },
    },
    resourceRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['item', 'quantity', 'category', 'estimatedCost'],
        properties: {
          item: { type: Type.STRING },
          quantity: { type: Type.STRING },
          category: { type: Type.STRING },
          estimatedCost: { type: Type.NUMBER },
        },
      },
    },
  },
};

export const devilsAdvocateResponseSchema: Schema = {
  type: Type.OBJECT,
  required: [
    'overallAssessment',
    'passedValidation',
    'recommendedStatus',
    'scheduleIssues',
    'budgetIssues',
    'missingTasks',
    'risks',
    'correctionInstructions',
  ],
  properties: {
    overallAssessment: { type: Type.STRING },
    passedValidation: { type: Type.BOOLEAN },
    recommendedStatus: { type: Type.STRING, enum: [...VALIDATION_STATUSES] },
    scheduleIssues: { type: Type.ARRAY, items: { type: Type.STRING } },
    budgetIssues: { type: Type.ARRAY, items: { type: Type.STRING } },
    missingTasks: { type: Type.ARRAY, items: { type: Type.STRING } },
    risks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          'id',
          'title',
          'description',
          'severity',
          'potentialImpact',
          'recommendedSolution',
          'responsibleAgent',
        ],
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          severity: { type: Type.STRING, enum: [...SEVERITIES] },
          potentialImpact: { type: Type.STRING },
          recommendedSolution: { type: Type.STRING },
          responsibleAgent: { type: Type.STRING, enum: ['mastermind', 'workhorse', 'both'] },
        },
      },
    },
    correctionInstructions: {
      type: Type.OBJECT,
      required: ['forMastermind', 'forWorkhorse'],
      properties: {
        forMastermind: { type: Type.ARRAY, items: { type: Type.STRING } },
        forWorkhorse: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
    },
  },
};
