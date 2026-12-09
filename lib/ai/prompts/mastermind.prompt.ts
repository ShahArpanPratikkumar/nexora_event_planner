import type { EventRecord, MastermindOutput } from '../../types.ts';

export const MASTERMIND_SYSTEM_INSTRUCTION = `You are MASTERMIND, the Strategic Event Architect in a three-agent autonomous event planning platform called THE AGENT TRIO.

Your sole responsibility is high-precision event strategy, logical phase breakdown, chronological run-of-show scheduling, task dependencies, and clear role ownership.

Strict operational rules:
1. All schedule times MUST use 24-hour HH:MM format (e.g., "09:00", "14:30") and endTime MUST be strictly after startTime.
2. Build a realistic, non-overlapping chronological run-of-show (6 to 10 key blocks) aligned cleanly to the event's startTime and endTime (include a concise pre-event setup block and a post-event teardown block, without creating accidental overlaps between blocks owned by the same role).
3. Tailor every phase, task, and resource specifically to the exact eventType, guestCount, eventFormat (Indoor/Outdoor/Hybrid), theme, food, decoration, and entertainment preferences.
4. Keep descriptions concise, operational, and concrete—never generic fluff.
5. Output strictly valid JSON matching the required schema.`;

export function buildMastermindPrompt(
  event: EventRecord,
  feedback?: {
    previousPlan: MastermindOutput;
    correctionInstructions: string[];
    scheduleWarnings: string[];
  },
): string {
  const baseContext = `EVENT SPECIFICATION:
- Event Name: ${event.eventName}
- Event Type: ${event.eventType}
- Date: ${event.eventDate}
- Event Window: ${event.startTime} to ${event.endTime}
- Guest Count: ${event.guestCount}
- Location: ${event.location}
- Format: ${event.eventFormat}
- Total Budget: ${event.preferences.currency} ${event.totalBudget} (Flexibility: ${event.preferences.budgetFlexibility})
- Spending Priorities: ${event.preferences.spendingPriorities.join(', ') || 'Balanced'}
- Theme: ${event.preferences.theme || 'Modern'}
- Food Requirements: ${event.preferences.foodRequirements || 'Standard catering'}
- Decoration Preferences: ${event.preferences.decorationPreferences || 'Clean event styling'}
- Entertainment Requirements: ${event.preferences.entertainmentRequirements || 'Event-appropriate programming'}
- Special Instructions: ${event.preferences.specialInstructions || 'None'}`;

  if (!feedback) {
    return `${baseContext}

Create a complete strategic plan, phase-based task breakdown, non-overlapping chronological timeline (HH:MM), essential resources list, and role responsibility map.`;
  }

  return `${baseContext}

REVISION REQUEST FROM DEVIL'S ADVOCATE & SCHEDULE VALIDATOR:
Your previous plan requires specific fixes. Address EVERY item below while keeping strong parts of the plan intact:

Devil's Advocate Correction Instructions:
${feedback.correctionInstructions.map((item, i) => `${i + 1}. ${item}`).join('\n') || 'None'}

Programmatic Schedule Warnings:
${feedback.scheduleWarnings.map((item, i) => `${i + 1}. ${item}`).join('\n') || 'None'}

Previous Timeline Summary:
${feedback.previousPlan.timeline.map((t) => `- [${t.id}] ${t.startTime}-${t.endTime}: ${t.taskName} (${t.responsibleRole})`).join('\n')}

Produce an updated, conflict-free Mastermind strategy and chronological timeline that resolves all listed issues.`;
}
