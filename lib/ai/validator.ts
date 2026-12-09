import {
  BUDGET_CATEGORIES,
  type BudgetCategory,
  type BudgetCategoryItem,
  type EventRecord,
  type ScheduleItem,
  type WorkhorseOutput,
} from '../types.ts';
import { parseTimeToMinutes } from '../validation.ts';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export interface ValidatedBudgetResult {
  workhorse: WorkhorseOutput;
  adjustments: string[];
  hadOverrun: boolean;
}

/**
 * Programmatically validates and recalculates all Workhorse budget numbers.
 * Guarantees:
 * - All 9 required budget categories exist cleanly
 * - Zero negative amounts
 * - Total allocated budget NEVER exceeds the user's totalBudget
 * - Exact percentage distribution, remaining budget, and per-guest cost
 */
export function validateAndNormalizeBudget(
  raw: {
    summary: string;
    budgetBreakdown: Array<{
      category: BudgetCategory;
      allocatedAmount: number;
      estimatedAmount: number;
      notes: string;
    }>;
    checklist: WorkhorseOutput['checklist'];
    resourceRequirements: WorkhorseOutput['resourceRequirements'];
  },
  event: EventRecord,
): ValidatedBudgetResult {
  const adjustments: string[] = [];
  const totalBudget = Math.max(1, round2(event.totalBudget));
  const guestCount = Math.max(1, event.guestCount);

  // Merge duplicates and ensure all 9 standard categories are represented
  const byCategory = new Map<
    BudgetCategory,
    { allocatedAmount: number; estimatedAmount: number; notes: string }
  >();

  for (const item of raw.budgetBreakdown) {
    const cleanAlloc = Math.max(0, Number.isFinite(item.allocatedAmount) ? item.allocatedAmount : 0);
    const cleanEst = Math.max(0, Number.isFinite(item.estimatedAmount) ? item.estimatedAmount : 0);
    const existing = byCategory.get(item.category);
    if (existing) {
      existing.allocatedAmount = round2(existing.allocatedAmount + cleanAlloc);
      existing.estimatedAmount = round2(existing.estimatedAmount + cleanEst);
      existing.notes = `${existing.notes}; ${item.notes}`;
    } else {
      byCategory.set(item.category, {
        allocatedAmount: round2(cleanAlloc),
        estimatedAmount: round2(cleanEst),
        notes: item.notes,
      });
    }
  }

  for (const category of BUDGET_CATEGORIES) {
    if (!byCategory.has(category)) {
      byCategory.set(category, {
        allocatedAmount: 0,
        estimatedAmount: 0,
        notes: 'No spend allocated for this event profile.',
      });
    }
  }

  let items = BUDGET_CATEGORIES.map((category) => {
    const entry = byCategory.get(category)!;
    return {
      category,
      allocatedAmount: round2(entry.allocatedAmount),
      estimatedAmount: round2(entry.estimatedAmount),
      notes: entry.notes,
    };
  });

  // Ensure Emergency Reserve has at least 5% if completely omitted and budget allows
  const emergencyItem = items.find((i) => i.category === 'Emergency Reserve')!;
  const initialAllocatedSum = round2(items.reduce((acc, i) => acc + i.allocatedAmount, 0));

  let hadOverrun = false;

  if (initialAllocatedSum === 0) {
    adjustments.push('AI returned zero total allocation; applied balanced fallback distribution within budget.');
    const defaultWeights: Record<BudgetCategory, number> = {
      Venue: 0.28,
      'Food & Catering': 0.26,
      Decoration: 0.1,
      Entertainment: 0.1,
      Marketing: 0.05,
      Equipment: 0.08,
      Transportation: 0.03,
      'Emergency Reserve': 0.07,
      Miscellaneous: 0.03,
    };
    items = items.map((item) => {
      const alloc = round2(totalBudget * defaultWeights[item.category]);
      return {
        ...item,
        allocatedAmount: alloc,
        estimatedAmount: round2(alloc * 0.94),
      };
    });
  } else if (initialAllocatedSum > totalBudget) {
    hadOverrun = true;
    const scaleFactor = totalBudget / initialAllocatedSum;
    adjustments.push(
      `Detected budget overrun (${initialAllocatedSum.toLocaleString()} allocated vs ${totalBudget.toLocaleString()} limit). Scaled allocations proportionally by ${(scaleFactor * 100).toFixed(1)}% so total never exceeds budget.`,
    );
    items = items.map((item) => {
      const scaledAlloc = Math.floor(item.allocatedAmount * scaleFactor * 100) / 100;
      const cappedEst = Math.min(scaledAlloc, round2(item.estimatedAmount * scaleFactor));
      return {
        ...item,
        allocatedAmount: scaledAlloc,
        estimatedAmount: cappedEst,
      };
    });
  }

  // Cap any individual estimatedAmount that exceeds its category allocation
  items = items.map((item) => {
    if (item.estimatedAmount > item.allocatedAmount && item.allocatedAmount > 0) {
      adjustments.push(
        `Capped ${item.category} estimated cost (${item.estimatedAmount}) to its allocated limit (${item.allocatedAmount}).`,
      );
      return { ...item, estimatedAmount: item.allocatedAmount };
    }
    return item;
  });

  // Guarantee hard mathematical ceiling after rounding
  let totalAllocated = round2(items.reduce((acc, i) => acc + i.allocatedAmount, 0));
  if (totalAllocated > totalBudget) {
    const excess = round2(totalAllocated - totalBudget);
    const largest = [...items].sort((a, b) => b.allocatedAmount - a.allocatedAmount)[0];
    if (largest) {
      largest.allocatedAmount = round2(Math.max(0, largest.allocatedAmount - excess));
      largest.estimatedAmount = Math.min(largest.estimatedAmount, largest.allocatedAmount);
    }
    totalAllocated = round2(items.reduce((acc, i) => acc + i.allocatedAmount, 0));
  }

  if (emergencyItem.allocatedAmount === 0 && totalBudget - totalAllocated > 0) {
    const reserveAdd = round2(Math.min(totalBudget - totalAllocated, totalBudget * 0.05));
    if (reserveAdd > 0) {
      emergencyItem.allocatedAmount = reserveAdd;
      emergencyItem.estimatedAmount = 0;
      emergencyItem.notes = 'Programmatically reserved contingency buffer from remaining funds.';
      adjustments.push(`Reserved ${reserveAdd} in Emergency Reserve from unallocated budget.`);
      totalAllocated = round2(items.reduce((acc, i) => acc + i.allocatedAmount, 0));
    }
  }

  const totalEstimated = round2(items.reduce((acc, i) => acc + i.estimatedAmount, 0));
  const remainingBudget = round2(Math.max(0, totalBudget - totalAllocated));
  const estimatedCostPerGuest = round2(totalEstimated / guestCount);

  const budgetBreakdown: BudgetCategoryItem[] = items.map((item) => ({
    ...item,
    percentage: totalBudget > 0 ? round2((item.allocatedAmount / totalBudget) * 100) : 0,
  }));

  return {
    workhorse: {
      summary: raw.summary,
      totalBudget,
      totalAllocated,
      totalEstimated,
      remainingBudget,
      estimatedCostPerGuest,
      budgetBreakdown,
      checklist: raw.checklist,
      resourceRequirements: raw.resourceRequirements,
      mathAdjustments: adjustments,
    },
    adjustments,
    hadOverrun,
  };
}

export interface ValidatedScheduleResult {
  schedule: ScheduleItem[];
  warnings: string[];
  hasBlockingConflict: boolean;
}

/**
 * Programmatically checks every schedule block for:
 * - Invalid HH:MM format or endTime <= startTime
 * - Chronological sorting
 * - Overlapping time ranges
 * - Blocks extending far outside the event start/end window (excluding reasonable pre-event setup / post-event teardown)
 */
export function validateAndAnnotateSchedule(
  rawSchedule: ScheduleItem[],
  event: EventRecord,
): ValidatedScheduleResult {
  const warnings: string[] = [];
  let hasBlockingConflict = false;

  const eventStart = parseTimeToMinutes(event.startTime);
  const eventEnd = parseTimeToMinutes(event.endTime);

  const normalized: ScheduleItem[] = rawSchedule.map((item, idx) => {
    const startMin = parseTimeToMinutes(item.startTime);
    const endMin = parseTimeToMinutes(item.endTime);
    let hasConflict = false;
    const reasons: string[] = [];

    if (startMin < 0 || endMin < 0) {
      hasConflict = true;
      hasBlockingConflict = true;
      reasons.push('Invalid HH:MM time format');
      warnings.push(`Schedule item "${item.taskName}" has an invalid time format (${item.startTime}–${item.endTime}).`);
    } else if (endMin <= startMin) {
      hasConflict = true;
      hasBlockingConflict = true;
      reasons.push('End time is not after start time');
      warnings.push(`Schedule item "${item.taskName}" ends at or before it starts (${item.startTime}–${item.endTime}).`);
    }

    const computedDuration = startMin >= 0 && endMin > startMin ? endMin - startMin : item.durationMinutes;

    if (eventStart >= 0 && eventEnd > eventStart && startMin >= 0 && endMin > startMin) {
      // Allow up to 120m pre-event setup and 90m post-event teardown
      if (startMin < eventStart - 180) {
        reasons.push('Scheduled more than 3 hours before event start');
        warnings.push(`"${item.taskName}" starts significantly before event start (${item.startTime} vs ${event.startTime}).`);
      }
      if (endMin > eventEnd + 120) {
        reasons.push('Extends more than 2 hours past event end');
        warnings.push(`"${item.taskName}" runs past event teardown window (${item.endTime} vs ${event.endTime}).`);
      }
    }

    return {
      ...item,
      id: item.id || `task-${idx + 1}`,
      durationMinutes: computedDuration,
      hasConflict,
      conflictReason: reasons.length > 0 ? reasons.join('; ') : undefined,
    };
  });

  // Sort chronologically by startTime
  normalized.sort((a, b) => {
    const aMin = parseTimeToMinutes(a.startTime);
    const bMin = parseTimeToMinutes(b.startTime);
    if (aMin < 0 && bMin < 0) return 0;
    if (aMin < 0) return 1;
    if (bMin < 0) return -1;
    return aMin - bMin;
  });

  // Detect overlapping tasks
  for (let i = 1; i < normalized.length; i += 1) {
    const prev = normalized[i - 1];
    const curr = normalized[i];
    const prevStart = parseTimeToMinutes(prev.startTime);
    const prevEnd = parseTimeToMinutes(prev.endTime);
    const currStart = parseTimeToMinutes(curr.startTime);
    const currEnd = parseTimeToMinutes(curr.endTime);

    if (prevStart >= 0 && prevEnd > prevStart && currStart >= 0 && currEnd > currStart) {
      if (currStart < prevEnd) {
        const overlapMins = Math.min(prevEnd, currEnd) - currStart;
        const msg = `Overlaps with "${prev.taskName}" by ${overlapMins} min`;
        curr.hasConflict = true;
        curr.conflictReason = curr.conflictReason ? `${curr.conflictReason}; ${msg}` : msg;
        prev.hasConflict = true;
        prev.conflictReason = prev.conflictReason
          ? `${prev.conflictReason}; Overlaps with "${curr.taskName}" by ${overlapMins} min`
          : `Overlaps with "${curr.taskName}" by ${overlapMins} min`;
        warnings.push(
          `Time overlap (${overlapMins}m) between "${prev.taskName}" (${prev.startTime}–${prev.endTime}) and "${curr.taskName}" (${curr.startTime}–${curr.endTime}).`,
        );
        // Same owner overlapping is a blocking conflict
        if (prev.responsibleRole.toLowerCase() === curr.responsibleRole.toLowerCase()) {
          hasBlockingConflict = true;
        }
      }
    }
  }

  return {
    schedule: normalized,
    warnings,
    hasBlockingConflict,
  };
}
