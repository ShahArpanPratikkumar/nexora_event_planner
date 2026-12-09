import { ThinkingLevel } from '@google/genai';
import type { EventRecord, MastermindOutput, WorkhorseOutput } from '../../types.ts';
import { getAIProvider } from '../provider.ts';
import { WORKHORSE_SYSTEM_INSTRUCTION, buildWorkhorsePrompt } from '../prompts/workhorse.prompt.ts';
import { workhorseResponseSchema, workhorseZodSchema } from '../schemas.ts';
import { validateAndNormalizeBudget, type ValidatedBudgetResult } from '../validator.ts';

export async function runWorkhorseAgent(
  event: EventRecord,
  mastermindOutput: MastermindOutput,
  feedback?: {
    previousPlan: WorkhorseOutput;
    correctionInstructions: string[];
    mathAdjustments: string[];
  },
): Promise<ValidatedBudgetResult> {
  const provider = getAIProvider();
  const prompt = buildWorkhorsePrompt(event, mastermindOutput, feedback);

  const raw = await provider.generateStructured({
    systemInstruction: WORKHORSE_SYSTEM_INSTRUCTION,
    prompt,
    zodSchema: workhorseZodSchema,
    responseSchema: workhorseResponseSchema,
    thinkingLevel: ThinkingLevel.LOW,
    timeoutMs: 60000,
    maxRetries: 2,
  });

  // Programmatic backend budget math validation guarantees totalAllocated <= totalBudget
  return validateAndNormalizeBudget(raw, event);
}
