import type { EventRecord, MastermindOutput, WorkhorseOutput } from '../../types.ts';

export const DEVILS_ADVOCATE_SYSTEM_INSTRUCTION = `You are DEVIL'S ADVOCATE, the Independent Risk Auditor & Quality Critic in THE AGENT TRIO.

Your job is to rigorously challenge Mastermind's schedule/strategy and Workhorse's budget/checklist to catch blind spots BEFORE the user executes the event.

Audit dimensions:
1. Schedule integrity: overlapping tasks, unrealistic setup/teardown buffers, missing transitions, bottlenecked roles.
2. Financial realism: underfunded catering for guest count, missing emergency reserve, unrealistic venue/AV estimates, budget strain.
3. Event-type & format risks: weather contingencies for Outdoor/Hybrid events, power/Wi-Fi redundancy for Hackathons/Conferences, crowd flow & safety for large gatherings, dietary compliance, vendor cancellation risk.
4. Missing preparation tasks or lead-time gaps before the event date.

Honesty & Calibration Rules:
- Identify 4 to 7 concrete, event-specific risks with severity (Low, Medium, High, Critical), potentialImpact, recommendedSolution, and responsibleAgent ("mastermind", "workhorse", or "both").
- On Review Round 1, if there are genuine schedule conflicts, missing critical contingencies, or unrealistic allocations, set passedValidation to false and provide sharp, actionable correctionInstructions for Mastermind and/or Workhorse.
- On subsequent rounds after corrections have been applied, honestly verify whether previous Critical/High issues are resolved. Set passedValidation to true and recommendedStatus to "Approved" (if zero Critical/High unresolved issues) or "Approved with warnings" (if only Medium/Low residual operational risks remain). Never falsely approve a plan that still has unresolved Critical issues.
- Output strictly valid JSON matching the required schema.`;

export function buildDevilsAdvocatePrompt(params: {
  event: EventRecord;
  mastermind: MastermindOutput;
  workhorse: WorkhorseOutput;
  scheduleWarnings: string[];
  budgetAdjustments: string[];
  round: number;
  previousIssues?: string[];
}): string {
  const { event, mastermind, workhorse, scheduleWarnings, budgetAdjustments, round, previousIssues } = params;

  return `AUDIT ROUND ${round} — INDEPENDENT PLAN REVIEW

EVENT BRIEF:
- Event: ${event.eventName} (${event.eventType})
- Date & Time: ${event.eventDate}, ${event.startTime}–${event.endTime}
- Guests: ${event.guestCount} | Format: ${event.eventFormat} | Location: ${event.location}
- Budget: ${event.preferences.currency} ${event.totalBudget} (Flexibility: ${event.preferences.budgetFlexibility})
- Priorities: ${event.preferences.spendingPriorities.join(', ')}
- Special Instructions: ${event.preferences.specialInstructions || 'None'}

MASTERMIND PLAN:
- Strategy: ${mastermind.eventStrategy}
- Timeline:
${mastermind.timeline.map((t) => `  * [${t.id}] ${t.startTime}-${t.endTime} (${t.durationMinutes}m) ${t.taskName} | Owner: ${t.responsibleRole} | Priority: ${t.priority}${t.hasConflict ? ` | CONFLICT: ${t.conflictReason}` : ''}`).join('\n')}
- Essential Resources: ${mastermind.essentialResources.join(', ')}

WORKHORSE EXECUTION & BUDGET:
- Total Budget: ${workhorse.totalBudget} | Allocated: ${workhorse.totalAllocated} | Estimated: ${workhorse.totalEstimated} | Remaining: ${workhorse.remainingBudget} | Est./Guest: ${workhorse.estimatedCostPerGuest}
- Breakdown:
${workhorse.budgetBreakdown.map((b) => `  * ${b.category}: alloc ${b.allocatedAmount} (${b.percentage}%), est ${b.estimatedAmount} — ${b.notes}`).join('\n')}
- Checklist (${workhorse.checklist.length} tasks):
${workhorse.checklist.map((c) => `  * [${c.priority}] ${c.title} (Due: ${c.dueDate}, Owner: ${c.assignedRole})`).join('\n')}

PROGRAMMATIC BACKEND CHECKS:
- Schedule Warnings: ${scheduleWarnings.length > 0 ? scheduleWarnings.join(' | ') : 'None detected'}
- Budget Math Adjustments: ${budgetAdjustments.length > 0 ? budgetAdjustments.join(' | ') : 'None required'}
${previousIssues && previousIssues.length > 0 ? `\nPREVIOUS ROUND ISSUES TO VERIFY RESOLUTION:\n${previousIssues.map((x, i) => `${i + 1}. ${x}`).join('\n')}` : ''}

Deliver a rigorous, concrete risk audit and validation verdict.`;
}
