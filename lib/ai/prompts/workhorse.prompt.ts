import { BUDGET_CATEGORIES, type EventRecord, type MastermindOutput, type WorkhorseOutput } from '../../types.ts';

export const WORKHORSE_SYSTEM_INSTRUCTION = `You are WORKHORSE, the Execution & Budget Operations Agent in THE AGENT TRIO.

Your sole responsibility is turning Mastermind's event strategy into a financially disciplined budget allocation, an actionable pre-event and day-of checklist, and a concrete resource list.

Strict financial & operational rules:
1. You MUST distribute budget across the 9 standard categories: ${BUDGET_CATEGORIES.join(', ')}.
2. CRITICAL MATH RULE: The sum of allocatedAmount across all categories MUST NEVER exceed the user's Total Budget. Aim to allocate 92%–100% of totalBudget, always reserving at least 5%–10% in "Emergency Reserve".
3. For every category, estimatedAmount MUST be <= allocatedAmount and >= 0.
4. Respect the user's spending priorities and guest count when pricing Venue, Food & Catering, Equipment, Entertainment, and Logistics.
5. Create 8 to 14 actionable checklist items with realistic due dates (YYYY-MM-DD) leading up to the event date (${new Date().getFullYear()} or relative to eventDate), clear priorities, and role ownership.
6. Output strictly valid JSON matching the required schema.`;

export function buildWorkhorsePrompt(
  event: EventRecord,
  mastermindOutput: MastermindOutput,
  feedback?: {
    previousPlan: WorkhorseOutput;
    correctionInstructions: string[];
    mathAdjustments: string[];
  },
): string {
  const baseContext = `EVENT DETAILS:
- Event Name: ${event.eventName}
- Event Type: ${event.eventType}
- Date: ${event.eventDate} (${event.startTime}–${event.endTime})
- Guest Count: ${event.guestCount}
- Format & Location: ${event.eventFormat} at ${event.location}
- HARD TOTAL BUDGET LIMIT: ${event.preferences.currency} ${event.totalBudget}
- Budget Flexibility: ${event.preferences.budgetFlexibility}
- Spending Priorities: ${event.preferences.spendingPriorities.join(', ') || 'Balanced'}
- Food Requirements: ${event.preferences.foodRequirements}
- Decoration Preferences: ${event.preferences.decorationPreferences}
- Entertainment Requirements: ${event.preferences.entertainmentRequirements}

MASTERMIND STRATEGY SUMMARY:
${mastermindOutput.eventStrategy}

MASTERMIND KEY PHASES & RESOURCES:
- Essential Resources: ${mastermindOutput.essentialResources.join(', ')}
- Roles: ${mastermindOutput.responsibilities.map((r) => r.role).join(', ')}
- Timeline Blocks (${mastermindOutput.timeline.length}): ${mastermindOutput.timeline.map((t) => `${t.startTime}-${t.endTime} ${t.taskName}`).join(' | ')}`;

  if (!feedback) {
    return `${baseContext}

Build a complete 9-category budget breakdown strictly within ${event.preferences.currency} ${event.totalBudget}, a detailed execution checklist with due dates prior to ${event.eventDate}, and a resource requirements table.`;
  }

  return `${baseContext}

REVISION REQUEST FROM DEVIL'S ADVOCATE & BUDGET VALIDATOR:
Address EVERY budget, resource, and checklist issue listed below while keeping total allocated spend strictly <= ${event.totalBudget}:

Devil's Advocate Instructions for Workhorse:
${feedback.correctionInstructions.map((item, i) => `${i + 1}. ${item}`).join('\n') || 'None'}

Programmatic Budget Adjustments Noted Previously:
${feedback.mathAdjustments.map((item, i) => `${i + 1}. ${item}`).join('\n') || 'None'}

Previous Budget Summary:
${feedback.previousPlan.budgetBreakdown.map((b) => `- ${b.category}: allocated ${b.allocatedAmount}, estimated ${b.estimatedAmount}`).join('\n')}

Generate the revised Workhorse budget, checklist, and resource plan.`;
}
