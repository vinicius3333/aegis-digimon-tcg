import { describeScriptGrammar } from "#api/customCards/aiReading/describeScriptGrammar";
import { formatAiExamples } from "#api/customCards/aiReading/formatAiExamples";
import { listActionExamples } from "#api/customCards/aiReading/listActionExamples";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";

export type AiInstructions = { rules: string; examples: string };

export function createAiInstructions(index: SuggestionIndex): AiInstructions {
  return {
    rules: `You turn one printed sentence of a Digimon TCG card into the JSON script that the Aegis game engine runs.

Reply with one JSON object and nothing else:
- {"script": {...}} when the grammar can express every rule in the sentence.
- {"unsupported": "<short reason>"} when it cannot. Never drop, add or change a rule to make a sentence fit. A wrong script is worse than no script.

The script has "effects" and, for requirement lines, keys such as "digivolutionRequirement" or "appFusionRequirement". Use only the keys and values in the grammar. Do not write the prose keys raw, coverage, residual or effectKey.

"their" in a sentence about the opponent means the opponent. "w/" means "with". Official wordings changed over the years; read the meaning, not the exact words.

<grammar>
Each family lists its variants as "variant: key=shape; key=shape". <Name> refers to a family. "!needs" lists required keys.

${describeScriptGrammar()}
</grammar>`,
    examples: `<official_examples>
${formatAiExamples(listActionExamples(index))}
</official_examples>`,
  };
}
