import { z } from 'zod';
import {
  BUDGET_CATEGORIES,
  BUDGET_FLEXIBILITIES,
  CURRENCIES,
  EVENT_FORMATS,
  EVENT_TYPES,
  PRIORITIES,
} from './types.ts';

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function parseTimeToMinutes(timeStr: string): number {
  const match = TIME_REGEX.exec(timeStr.trim());
  if (!match) return -1;
  return Number(match[1]) * 60 + Number(match[2]);
}

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(120),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be under 128 characters'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(128),
});

export const eventPreferencesSchema = z.object({
  theme: z.string().trim().max(120).default('Modern Minimalist'),
  foodRequirements: z.string().trim().max(300).default('Standard catering with vegetarian options'),
  decorationPreferences: z.string().trim().max(300).default('Clean architectural lighting and signage'),
  entertainmentRequirements: z.string().trim().max(300).default('Background audio and keynote AV'),
  specialInstructions: z.string().trim().max(1000).default(''),
  budgetFlexibility: z.enum(BUDGET_FLEXIBILITIES).default('Moderate'),
  spendingPriorities: z.array(z.string().trim().min(1).max(60)).max(9).default(['Venue', 'Food & Catering']),
  currency: z.enum(CURRENCIES).default('USD'),
});

const baseEventObjectSchema = z.object({
  eventName: z.string().trim().min(3, 'Event name must be at least 3 characters').max(120),
  eventType: z.enum(EVENT_TYPES),
  eventDate: z
    .string()
    .regex(DATE_REGEX, 'Event date must use YYYY-MM-DD format')
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid calendar date'),
  startTime: z.string().regex(TIME_REGEX, 'Start time must use HH:MM (24-hour) format'),
  endTime: z.string().regex(TIME_REGEX, 'End time must use HH:MM (24-hour) format'),
  guestCount: z.coerce
    .number()
    .int('Guest count must be a whole number')
    .min(1, 'Guest count must be at least 1')
    .max(100000, 'Guest count cannot exceed 100,000'),
  location: z.string().trim().min(2, 'Location is required').max(180),
  eventFormat: z.enum(EVENT_FORMATS),
  totalBudget: z.coerce
    .number()
    .positive('Budget must be greater than zero')
    .max(100000000, 'Budget exceeds maximum supported limit'),
  preferences: eventPreferencesSchema,
});

export const createEventSchema = baseEventObjectSchema.refine(
  (data) => {
    const start = parseTimeToMinutes(data.startTime);
    const end = parseTimeToMinutes(data.endTime);
    return start >= 0 && end > start;
  },
  {
    message: 'End time must be later than start time',
    path: ['endTime'],
  },
);

export const updateEventSchema = baseEventObjectSchema
  .partial()
  .extend({
    preferences: eventPreferencesSchema.partial().optional(),
  })
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return parseTimeToMinutes(data.endTime) > parseTimeToMinutes(data.startTime);
      }
      return true;
    },
    {
      message: 'End time must be later than start time',
      path: ['endTime'],
    },
  );

export const createChecklistSchema = z.object({
  eventId: z.string().trim().min(1, 'Event ID is required'),
  title: z.string().trim().min(2, 'Task title is required').max(180),
  description: z.string().trim().max(500).default(''),
  priority: z.enum(PRIORITIES).default('Medium'),
  dueDate: z.string().trim().min(1, 'Due date is required').max(40),
  assignedRole: z.string().trim().min(1, 'Assigned role is required').max(80).default('Event Coordinator'),
  category: z.string().trim().max(60).default('Operations'),
  completed: z.boolean().default(false),
});

export const updateChecklistSchema = z.object({
  title: z.string().trim().min(2).max(180).optional(),
  description: z.string().trim().max(500).optional(),
  priority: z.enum(PRIORITIES).optional(),
  dueDate: z.string().trim().min(1).max(40).optional(),
  assignedRole: z.string().trim().min(1).max(80).optional(),
  category: z.string().trim().max(60).optional(),
  completed: z.boolean().optional(),
});

export const createExpenseSchema = z.object({
  eventId: z.string().trim().min(1, 'Event ID is required'),
  category: z.enum(BUDGET_CATEGORIES),
  title: z.string().trim().min(2, 'Expense title is required').max(140),
  amount: z.coerce.number().positive('Expense amount must be greater than zero').max(100000000),
  vendor: z.string().trim().max(120).default(''),
  date: z.string().regex(DATE_REGEX, 'Date must use YYYY-MM-DD format'),
  notes: z.string().trim().max(400).default(''),
});

export const updateExpenseSchema = z.object({
  category: z.enum(BUDGET_CATEGORIES).optional(),
  title: z.string().trim().min(2, 'Expense title is required').max(140).optional(),
  amount: z.coerce.number().positive('Expense amount must be greater than zero').max(100000000).optional(),
  vendor: z.string().trim().max(120).optional(),
  date: z.string().regex(DATE_REGEX, 'Date must use YYYY-MM-DD format').optional(),
  notes: z.string().trim().max(400).optional(),
});

export const aiEventRequestSchema = z.object({
  eventId: z.string().trim().min(1, 'eventId is required'),
});
