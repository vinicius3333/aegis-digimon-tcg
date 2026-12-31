import { createHash } from "node:crypto";
import { AI_READING_MODEL } from "#api/customCards/aiReading/aiReadingModel";
import type { AiSentence } from "#api/customCards/aiReading/AiSentence";
import type { AiInstructions } from "#api/customCards/aiReading/createAiInstructions";
import { normalizeClauseText } from "#api/customCards/suggestion/normalizeClauseText";

type Params = AiSentence & Pick<AiInstructions, "rules">;

export function getAiReadingKey({ section, text, rules }: Params): string {
  return createHash("sha256")
    .update(JSON.stringify([AI_READING_MODEL, rules, section, normalizeClauseText(text)]))
    .digest("hex");
}
