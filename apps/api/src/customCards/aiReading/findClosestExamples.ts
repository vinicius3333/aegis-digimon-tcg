import { CustomTextSection } from "@aegis/shared/customCards/CustomTextSection";
import type { AiExample } from "#api/customCards/aiReading/AiExample";
import { aiReadingLimits } from "#api/customCards/aiReading/aiReadingLimits";
import type { AiSentence } from "#api/customCards/aiReading/AiSentence";
import { formatAiScript } from "#api/customCards/aiReading/formatAiScript";
import { scoreWordings } from "#api/customCards/suggestion/scoreWordings";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";

type Params = AiSentence & { index: SuggestionIndex };

export async function findClosestExamples({ index, section, text }: Params): Promise<AiExample[]> {
  const closest = scoreWordings({ index, text })
    .sort((first, second) => second.score - first.score)
    .slice(0, aiReadingLimits.closestWordingsMax);
  const examples: AiExample[] = [];
  for (const { wording } of closest) {
    if (examples.length === aiReadingLimits.closestExamplesMax) {
      break;
    }
    const script =
      (await readWording({ index, section, text: wording.text })) ??
      (await readWording({ index, section: CustomTextSection.EFFECT.value, text: wording.text }));
    if (script !== null) {
      examples.push({ text: wording.text, script: formatAiScript(JSON.parse(script)) });
    }
  }
  return examples;
}

async function readWording({ index, section, text }: Params): Promise<string | null> {
  const { textKey } = Object.values(CustomTextSection).find(({ value }) => value === section)!;
  const { script } = await suggestScript({ index, request: { [textKey]: text } });
  return script;
}
