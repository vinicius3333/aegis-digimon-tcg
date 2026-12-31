import type { AiExample } from "#api/customCards/aiReading/AiExample";

export function formatAiExamples(examples: readonly AiExample[]): string {
  return examples.map(({ text, script }) => `${text}\n${script}`).join("\n\n");
}
