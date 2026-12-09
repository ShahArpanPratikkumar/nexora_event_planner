import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { repository } from '../db/repository.ts';
import type {
  AgentRoleKey,
  AgentStatusType,
  ChecklistTaskRecord,
  DevilsAdvocateOutput,
  EventPlanRecord,
  EventRecord,
  MastermindOutput,
  OrchestrationJobState,
  RevisionRoundRecord,
  ValidationStatus,
  WorkhorseOutput,
} from '../types.ts';
import { runDevilsAdvocateAgent } from './agents/devils-advocate.ts';
import { runMastermindAgent } from './agents/mastermind.ts';
import { runWorkhorseAgent } from './agents/workhorse.ts';
import { AIProviderError, getAIProvider } from './provider.ts';
import { validateAndAnnotateSchedule } from './validator.ts';

const MAX_REVIEW_ROUNDS = 2;

const jobs = new Map<string, OrchestrationJobState>();
export const orchestrationEmitter = new EventEmitter();
orchestrationEmitter.setMaxListeners(100);

function nowIso(): string {
  return new Date().toISOString();
}

function createInitialJobState(jobId: string, event: EventRecord): OrchestrationJobState {
  const ts = nowIso();
  return {
    jobId,
    eventId: event.id,
    userId: event.userId,
    status: 'running',
    activeAgent: null,
    round: 1,
    maxRounds: MAX_REVIEW_ROUNDS,
    agents: {
      mastermind: {
        role: 'mastermind',
        name: 'Mastermind',
        subtitle: 'Planning & Strategy Agent',
        status: 'Waiting',
        currentTask: 'Queued to analyze event brief',
        completedTasks: [],
        outputSummary: '',
        updatedAt: ts,
      },
      workhorse: {
        role: 'workhorse',
        name: 'Workhorse',
        subtitle: 'Execution & Budget Agent',
        status: 'Waiting',
        currentTask: 'Waiting for Mastermind strategy',
        completedTasks: [],
        outputSummary: '',
        updatedAt: ts,
      },
      devilsAdvocate: {
        role: 'devilsAdvocate',
        name: "Devil's Advocate",
        subtitle: 'Validation & Risk Agent',
        status: 'Waiting',
        currentTask: 'Waiting for strategy and budget outputs',
        completedTasks: [],
        outputSummary: '',
        updatedAt: ts,
      },
    },
    reviewFeedback: [],
    correctionStatus: 'Initializing multi-agent workspace',
    logs: [
      {
        timestamp: ts,
        agent: 'orchestrator',
        message: `Shared event context created for "${event.eventName}" (${event.guestCount} guests, ${event.preferences.currency} ${event.totalBudget.toLocaleString()}).`,
        level: 'info',
      },
    ],
    startedAt: ts,
  };
}

function emitUpdate(job: OrchestrationJobState): void {
  jobs.set(job.jobId, job);
  orchestrationEmitter.emit(`job:${job.jobId}`, structuredClone(job));
}

function updateAgent(
  job: OrchestrationJobState,
  role: AgentRoleKey,
  status: AgentStatusType,
  currentTask: string,
  extra?: { completedTask?: string; outputSummary?: string },
): void {
  const node = job.agents[role];
  node.status = status;
  node.currentTask = currentTask;
  node.updatedAt = nowIso();
  if (extra?.completedTask && !node.completedTasks.includes(extra.completedTask)) {
    node.completedTasks.push(extra.completedTask);
  }
  if (extra?.outputSummary !== undefined) {
    node.outputSummary = extra.outputSummary;
  }
  job.activeAgent = status === 'Completed' || status === 'Waiting' || status === 'Failed' ? job.activeAgent : role;
  emitUpdate(job);
}

function addLog(
  job: OrchestrationJobState,
  agent: AgentRoleKey | 'orchestrator',
  message: string,
  level: 'info' | 'warning' | 'success' | 'error' = 'info',
): void {
  job.logs.push({ timestamp: nowIso(), agent, message, level });
  emitUpdate(job);
}

export function getOrchestrationJob(jobId: string): OrchestrationJobState | null {
  return jobs.get(jobId) ?? null;
}

export function getLatestJobForEvent(eventId: string, userId: string): OrchestrationJobState | null {
  let latest: OrchestrationJobState | null = null;
  for (const job of jobs.values()) {
    if (job.eventId === eventId && job.userId === userId) {
      if (!latest || job.startedAt > latest.startedAt) {
        latest = job;
      }
    }
  }
  return latest;
}

function determineHonestValidationStatus(params: {
  audit: DevilsAdvocateOutput;
  hasBlockingScheduleConflict: boolean;
  budgetRemaining: number;
}): ValidationStatus {
  const { audit, hasBlockingScheduleConflict } = params;
  const unresolvedCritical = audit.risks.filter((r) => r.severity === 'Critical' && !r.resolved);
  const unresolvedHigh = audit.risks.filter((r) => r.severity === 'High' && !r.resolved);

  if (hasBlockingScheduleConflict || unresolvedCritical.length > 0) {
    return 'Needs attention';
  }
  if (
    !audit.passedValidation ||
    unresolvedHigh.length > 0 ||
    audit.scheduleIssues.length > 0 ||
    audit.budgetIssues.length > 0
  ) {
    return 'Approved with warnings';
  }
  return audit.recommendedStatus === 'Needs attention' ? 'Needs attention' : audit.recommendedStatus;
}

/**
 * Starts real backend multi-agent orchestration asynchronously and immediately returns the job state
 * so the frontend can subscribe via SSE (/api/ai/jobs/:jobId/stream) or polling (/api/ai/jobs/:jobId).
 */
export function startEventOrchestration(event: EventRecord): OrchestrationJobState {
  const provider = getAIProvider();
  if (!provider.isConfigured()) {
    throw new AIProviderError(
      'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets (or .env) to run live AI agents, or explore the clearly labeled Demo Mode.',
      503,
      'MISSING_API_KEY',
    );
  }

  const jobId = crypto.randomUUID();
  const job = createInitialJobState(jobId, event);
  emitUpdate(job);

  void executeOrchestrationPipeline(job, event);
  return structuredClone(job);
}

async function executeOrchestrationPipeline(
  job: OrchestrationJobState,
  event: EventRecord,
): Promise<void> {
  const provider = getAIProvider();
  const revisionHistory: RevisionRoundRecord[] = [];
  const fixedIssues: string[] = [];

  try {
    await repository.updateEvent(event.id, event.userId, { status: 'planning' });

    // =========================================================================
    // STAGE 1: MASTERMIND — Planning & Strategy
    // =========================================================================
    job.activeAgent = 'mastermind';
    job.correctionStatus = 'Mastermind is designing the event strategy and schedule';
    updateAgent(job, 'mastermind', 'Analyzing', 'Analyzing event requirements, guest capacity, and format');
    addLog(job, 'mastermind', 'Analyzing event requirements, timing window, and operational constraints.');

    updateAgent(job, 'mastermind', 'Working', 'Building task phases, dependencies, and chronological run-of-show');
    let mastermindOutput: MastermindOutput = await runMastermindAgent(event);

    let scheduleCheck = validateAndAnnotateSchedule(mastermindOutput.timeline, event);
    mastermindOutput = { ...mastermindOutput, timeline: scheduleCheck.schedule };

    updateAgent(job, 'mastermind', 'Completed', 'Initial strategy and schedule delivered', {
      completedTask: `Created ${mastermindOutput.taskBreakdown.length} phases and ${mastermindOutput.timeline.length} timeline blocks`,
      outputSummary: mastermindOutput.eventStrategy,
    });
    addLog(
      job,
      'mastermind',
      `Completed strategy with ${mastermindOutput.timeline.length} timeline blocks and ${mastermindOutput.responsibilities.length} role assignments.${scheduleCheck.warnings.length > 0 ? ` (${scheduleCheck.warnings.length} schedule warning(s) flagged for review)` : ''}`,
      scheduleCheck.warnings.length > 0 ? 'warning' : 'success',
    );

    // =========================================================================
    // STAGE 2: WORKHORSE — Execution & Budget
    // =========================================================================
    job.activeAgent = 'workhorse';
    job.correctionStatus = 'Workhorse is allocating budget and generating the execution checklist';
    updateAgent(job, 'workhorse', 'Analyzing', 'Ingesting Mastermind phases and spending priorities');
    addLog(job, 'workhorse', 'Received Mastermind blueprint. Modeling 9-category budget and checklist.');

    updateAgent(job, 'workhorse', 'Working', 'Allocating budget within ceiling and compiling checklist');
    let budgetCheck = await runWorkhorseAgent(event, mastermindOutput);
    let workhorseOutput: WorkhorseOutput = budgetCheck.workhorse;

    updateAgent(job, 'workhorse', 'Completed', 'Budget validated and checklist compiled', {
      completedTask: `Allocated ${event.preferences.currency} ${workhorseOutput.totalAllocated.toLocaleString()} across 9 categories (${workhorseOutput.checklist.length} checklist tasks)`,
      outputSummary: `${workhorseOutput.summary} (${event.preferences.currency} ${workhorseOutput.estimatedCostPerGuest.toLocaleString()}/guest, ${event.preferences.currency} ${workhorseOutput.remainingBudget.toLocaleString()} unallocated reserve)`,
    });
    addLog(
      job,
      'workhorse',
      `Budget validated programmatically: ${event.preferences.currency} ${workhorseOutput.totalAllocated.toLocaleString()} / ${event.totalBudget.toLocaleString()} allocated (${workhorseOutput.checklist.length} checklist items).`,
      budgetCheck.hadOverrun ? 'warning' : 'success',
    );

    // =========================================================================
    // STAGE 3: DEVIL'S ADVOCATE + BOUNDED SELF-CORRECTION LOOP
    // =========================================================================
    let devilsAdvocateOutput!: DevilsAdvocateOutput;
    let previousIssues: string[] = [];

    for (let round = 1; round <= MAX_REVIEW_ROUNDS; round += 1) {
      job.round = round;
      job.activeAgent = 'devilsAdvocate';
      job.correctionStatus =
        round === 1
          ? "Devil's Advocate is auditing schedule, budget, and operational risks"
          : `Devil's Advocate is re-validating revisions (Round ${round} of ${MAX_REVIEW_ROUNDS})`;

      updateAgent(
        job,
        'devilsAdvocate',
        'Reviewing',
        `Auditing schedule conflicts, budget realism, and contingencies (Round ${round})`,
      );
      addLog(
        job,
        'devilsAdvocate',
        `Starting independent audit round ${round} of ${MAX_REVIEW_ROUNDS}.`,
      );

      devilsAdvocateOutput = await runDevilsAdvocateAgent({
        event,
        mastermind: mastermindOutput,
        workhorse: workhorseOutput,
        scheduleWarnings: scheduleCheck.warnings,
        budgetAdjustments: budgetCheck.adjustments,
        round,
        previousIssues: previousIssues.length > 0 ? previousIssues : undefined,
      });

      const currentIssues = [
        ...devilsAdvocateOutput.scheduleIssues,
        ...devilsAdvocateOutput.budgetIssues,
        ...devilsAdvocateOutput.missingTasks,
        ...devilsAdvocateOutput.risks
          .filter((r) => r.severity === 'Critical' || r.severity === 'High')
          .map((r) => `[${r.severity}] ${r.title}`),
      ];

      job.reviewFeedback = currentIssues;

      const needsMastermindFix =
        devilsAdvocateOutput.correctionInstructions.forMastermind.length > 0 ||
        scheduleCheck.hasBlockingConflict;
      const needsWorkhorseFix =
        devilsAdvocateOutput.correctionInstructions.forWorkhorse.length > 0 ||
        budgetCheck.hadOverrun;

      const shouldTriggerCorrection =
        round < MAX_REVIEW_ROUNDS &&
        (!devilsAdvocateOutput.passedValidation ||
          scheduleCheck.hasBlockingConflict ||
          devilsAdvocateOutput.risks.some((r) => r.severity === 'Critical' || r.severity === 'High')) &&
        (needsMastermindFix || needsWorkhorseFix);

      updateAgent(
        job,
        'devilsAdvocate',
        'Completed',
        shouldTriggerCorrection
          ? `Found ${currentIssues.length} issue(s); sending back for self-correction`
          : `Audit round ${round} complete`,
        {
          completedTask: `Round ${round}: Identified ${devilsAdvocateOutput.risks.length} risks (${devilsAdvocateOutput.recommendedStatus})`,
          outputSummary: devilsAdvocateOutput.overallAssessment,
        },
      );

      addLog(
        job,
        'devilsAdvocate',
        `Round ${round} verdict: ${devilsAdvocateOutput.recommendedStatus} (${devilsAdvocateOutput.risks.length} risks identified, ${currentIssues.length} actionable issue(s)).`,
        devilsAdvocateOutput.passedValidation ? 'success' : 'warning',
      );

      if (!shouldTriggerCorrection) {
        if (round > 1) {
          // Track which prior issues disappeared in this verification round
          for (const oldIssue of previousIssues) {
            if (!currentIssues.some((ci) => ci.toLowerCase() === oldIssue.toLowerCase())) {
              fixedIssues.push(oldIssue);
            }
          }
          revisionHistory.push({
            round,
            timestamp: nowIso(),
            triggeredByIssues: previousIssues,
            mastermindRevised: false,
            workhorseRevised: false,
            resolvedIssues: [...fixedIssues],
            remainingIssues: currentIssues,
            summary: `Re-validation completed on round ${round}. ${fixedIssues.length} prior issue(s) resolved; status set to ${devilsAdvocateOutput.recommendedStatus}.`,
          });
        }
        break;
      }

      // Trigger targeted self-correction on responsible agents
      job.correctionStatus = `Self-correction loop active: routing feedback from Round ${round}`;
      addLog(
        job,
        'orchestrator',
        `Routing Devil's Advocate feedback back to ${[
          needsMastermindFix ? 'Mastermind' : null,
          needsWorkhorseFix ? 'Workhorse' : null,
        ]
          .filter(Boolean)
          .join(' & ')}.`,
        'warning',
      );

      let mastermindRevised = false;
      let workhorseRevised = false;

      if (needsMastermindFix) {
        job.activeAgent = 'mastermind';
        updateAgent(job, 'mastermind', 'Fixing', 'Resolving schedule conflicts and strategic gaps');
        addLog(job, 'mastermind', 'Applying self-correction instructions to strategy and timeline.');

        const instructions =
          devilsAdvocateOutput.correctionInstructions.forMastermind.length > 0
            ? devilsAdvocateOutput.correctionInstructions.forMastermind
            : scheduleCheck.warnings;

        mastermindOutput = await runMastermindAgent(event, {
          previousPlan: mastermindOutput,
          correctionInstructions: instructions,
          scheduleWarnings: scheduleCheck.warnings,
        });

        scheduleCheck = validateAndAnnotateSchedule(mastermindOutput.timeline, event);
        mastermindOutput = { ...mastermindOutput, timeline: scheduleCheck.schedule };
        mastermindRevised = true;

        updateAgent(job, 'mastermind', 'Completed', 'Revisions applied to strategy and timeline', {
          completedTask: `Revised timeline (${mastermindOutput.timeline.length} blocks) after Round ${round} critique`,
          outputSummary: mastermindOutput.eventStrategy,
        });
        addLog(job, 'mastermind', 'Delivered revised schedule and strategy.', 'success');
      }

      if (needsWorkhorseFix || mastermindRevised) {
        job.activeAgent = 'workhorse';
        updateAgent(job, 'workhorse', 'Fixing', 'Rebalancing budget allocations and checklist tasks');
        addLog(job, 'workhorse', 'Applying self-correction instructions and syncing with revised strategy.');

        const instructions =
          devilsAdvocateOutput.correctionInstructions.forWorkhorse.length > 0
            ? devilsAdvocateOutput.correctionInstructions.forWorkhorse
            : ['Re-align budget and checklist with updated Mastermind timeline while respecting total budget.'];

        budgetCheck = await runWorkhorseAgent(event, mastermindOutput, {
          previousPlan: workhorseOutput,
          correctionInstructions: instructions,
          mathAdjustments: budgetCheck.adjustments,
        });
        workhorseOutput = budgetCheck.workhorse;
        workhorseRevised = true;

        updateAgent(job, 'workhorse', 'Completed', 'Rebalanced budget and updated checklist', {
          completedTask: `Rebalanced budget (${event.preferences.currency} ${workhorseOutput.totalAllocated.toLocaleString()}) after Round ${round} critique`,
          outputSummary: workhorseOutput.summary,
        });
        addLog(
          job,
          'workhorse',
          `Budget re-verified programmatically: ${event.preferences.currency} ${workhorseOutput.totalAllocated.toLocaleString()} allocated, ${event.preferences.currency} ${workhorseOutput.remainingBudget.toLocaleString()} remaining.`,
          'success',
        );
      }

      previousIssues = currentIssues;
      revisionHistory.push({
        round,
        timestamp: nowIso(),
        triggeredByIssues: currentIssues,
        mastermindRevised,
        workhorseRevised,
        resolvedIssues: [],
        remainingIssues: [],
        summary: `Triggered targeted fixes (${mastermindRevised ? 'Mastermind' : ''}${mastermindRevised && workhorseRevised ? ' + ' : ''}${workhorseRevised ? 'Workhorse' : ''}) based on ${currentIssues.length} flagged issue(s).`,
      });
    }

    // Final honest validation decision
    const validationStatus = determineHonestValidationStatus({
      audit: devilsAdvocateOutput,
      hasBlockingScheduleConflict: scheduleCheck.hasBlockingConflict,
      budgetRemaining: workhorseOutput.remainingBudget,
    });

    const unresolvedIssues = [
      ...devilsAdvocateOutput.scheduleIssues,
      ...devilsAdvocateOutput.budgetIssues,
      ...devilsAdvocateOutput.missingTasks,
      ...scheduleCheck.warnings,
    ];

    const existingPlans = await repository.listPlansByEvent(event.id, event.userId);
    const nextVersion = existingPlans.length > 0 ? existingPlans[0].version + 1 : 1;

    const planRecord: EventPlanRecord = {
      id: crypto.randomUUID(),
      eventId: event.id,
      userId: event.userId,
      version: nextVersion,
      provider: provider.name,
      model: provider.model,
      isDemoData: false,
      mastermindOutput,
      workhorseOutput,
      devilsAdvocateOutput,
      schedule: mastermindOutput.timeline,
      budgetBreakdown: workhorseOutput.budgetBreakdown,
      riskAnalysis: {
        summary: devilsAdvocateOutput.overallAssessment,
        risks: devilsAdvocateOutput.risks,
        fixedIssues,
        unresolvedIssues,
        programmaticScheduleWarnings: scheduleCheck.warnings,
        programmaticBudgetNotes: budgetCheck.adjustments,
      },
      revisionHistory,
      validationStatus,
      reviewCount: job.round,
      generatedAt: nowIso(),
    };

    await repository.savePlan(planRecord);

    // Populate persisted checklist tasks from Workhorse output
    const createdAt = nowIso();
    const checklistTasks: ChecklistTaskRecord[] = workhorseOutput.checklist.map((item) => ({
      id: crypto.randomUUID(),
      eventId: event.id,
      userId: event.userId,
      title: item.title,
      description: item.description,
      priority: item.priority,
      dueDate: item.dueDate,
      completed: false,
      assignedRole: item.assignedRole,
      category: item.category || 'Operations',
      createdAt,
      updatedAt: createdAt,
    }));
    await repository.replaceGeneratedChecklist(event.id, event.userId, checklistTasks);
    await repository.updateEvent(event.id, event.userId, { status: 'planned' });

    job.status = 'completed';
    job.activeAgent = null;
    job.planId = planRecord.id;
    job.validationStatus = validationStatus;
    job.correctionStatus = `Finalized (Version ${nextVersion}) — ${validationStatus}`;
    job.completedAt = nowIso();
    addLog(
      job,
      'orchestrator',
      `Event plan v${nextVersion} saved successfully. Final validation status: ${validationStatus}.`,
      'success',
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'An unexpected error occurred during AI orchestration.';
    const active = job.activeAgent;
    if (active) {
      updateAgent(job, active, 'Failed', message);
    }
    job.status = 'failed';
    job.error = message;
    job.correctionStatus = 'Orchestration stopped due to an error';
    job.completedAt = nowIso();
    addLog(job, 'orchestrator', message, 'error');
    await repository.updateEvent(event.id, event.userId, { status: 'failed' });
  }
}

/**
 * Runs a standalone Devil's Advocate review against an existing saved plan
 * (for POST /api/ai/review-plan).
 */
export async function runStandalonePlanReview(
  event: EventRecord,
  existingPlan: EventPlanRecord,
): Promise<EventPlanRecord> {
  const scheduleCheck = validateAndAnnotateSchedule(existingPlan.schedule, event);
  const audit = await runDevilsAdvocateAgent({
    event,
    mastermind: existingPlan.mastermindOutput,
    workhorse: existingPlan.workhorseOutput,
    scheduleWarnings: scheduleCheck.warnings,
    budgetAdjustments: existingPlan.workhorseOutput.mathAdjustments ?? [],
    round: existingPlan.reviewCount + 1,
    previousIssues: existingPlan.riskAnalysis.unresolvedIssues,
  });

  const validationStatus = determineHonestValidationStatus({
    audit,
    hasBlockingScheduleConflict: scheduleCheck.hasBlockingConflict,
    budgetRemaining: existingPlan.workhorseOutput.remainingBudget,
  });

  const newPlan: EventPlanRecord = {
    ...existingPlan,
    id: crypto.randomUUID(),
    version: existingPlan.version + 1,
    devilsAdvocateOutput: audit,
    riskAnalysis: {
      ...existingPlan.riskAnalysis,
      summary: audit.overallAssessment,
      risks: audit.risks,
      unresolvedIssues: [...audit.scheduleIssues, ...audit.budgetIssues, ...audit.missingTasks, ...scheduleCheck.warnings],
      programmaticScheduleWarnings: scheduleCheck.warnings,
    },
    revisionHistory: [
      ...existingPlan.revisionHistory,
      {
        round: existingPlan.reviewCount + 1,
        timestamp: nowIso(),
        triggeredByIssues: ['Manual re-review requested by organizer'],
        mastermindRevised: false,
        workhorseRevised: false,
        resolvedIssues: existingPlan.riskAnalysis.fixedIssues,
        remainingIssues: [...audit.scheduleIssues, ...audit.budgetIssues, ...audit.missingTasks],
        summary: `Standalone Devil's Advocate audit completed. Status: ${validationStatus}.`,
      },
    ],
    validationStatus,
    reviewCount: existingPlan.reviewCount + 1,
    generatedAt: nowIso(),
  };

  await repository.savePlan(newPlan);
  return newPlan;
}
