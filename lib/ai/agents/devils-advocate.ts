import { ThinkingLevel } from '@google/genai';
import type { DevilsAdvocateOutput, EventRecord, MastermindOutput, WorkhorseOutput } from '../../types.ts';
import { getAIProvider } from '../provider.ts';
import {
  DEVILS_ADVOCATE_SYSTEM_INSTRUCTION,
  buildDevilsAdvocatePrompt,
} from '../prompts/devils-advocate.prompt.ts';
import { devilsAdvocateResponseSchema, devilsAdvocateZodSchema } from '../schemas.ts';

export async function runDevilsAdvocateAgent(params: {
  event: EventRecord;
  mastermind: MastermindOutput;
  workhorse: WorkhorseOutput;
  scheduleWarnings: string[];
  budgetAdjustments: string[];
  round: number;
  previousIssues?: string[];
}): Promise<DevilsAdvocateOutput> {
  const provider = getAIProvider();
  const prompt = buildDevilsAdvocatePrompt(params);

  return provider.generateStructured<DevilsAdvocateOutput>({
    systemInstruction: DEVILS_ADVOCATE_SYSTEM_INSTRUCTION,
    prompt,
    zodSchema: devilsAdvocateZodSchema,
    responseSchema: devilsAdvocateResponseSchema,
    thinkingLevel: ThinkingLevel.LOW,
    timeoutMs: 60000,
    maxRetries: 2,
  });
}
