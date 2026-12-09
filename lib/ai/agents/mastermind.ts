import { ThinkingLevel } from '@google/genai';
import type { EventRecord, MastermindOutput } from '../../types.ts';
import { getAIProvider } from '../provider.ts';
import { MASTERMIND_SYSTEM_INSTRUCTION, buildMastermindPrompt } from '../prompts/mastermind.prompt.ts';
import { mastermindResponseSchema, mastermindZodSchema } from '../schemas.ts';

export async function runMastermindAgent(
  event: EventRecord,
  feedback?: {
    previousPlan: MastermindOutput;
    correctionInstructions: string[];
    scheduleWarnings: string[];
  },
): Promise<MastermindOutput> {
  const provider = getAIProvider();
  const prompt = buildMastermindPrompt(event, feedback);

  return provider.generateStructured<MastermindOutput>({
    systemInstruction: MASTERMIND_SYSTEM_INSTRUCTION,
    prompt,
    zodSchema: mastermindZodSchema,
    responseSchema: mastermindResponseSchema,
    thinkingLevel: ThinkingLevel.LOW,
    timeoutMs: 60000,
    maxRetries: 2,
  });
}
