import { validateCustomScript } from "@aegis/shared/customCards/script/validateCustomScript";
import type { AiExample } from "#api/customCards/aiReading/AiExample";
import { aiReadingLimits } from "#api/customCards/aiReading/aiReadingLimits";
import { formatAiScript } from "#api/customCards/aiReading/formatAiScript";
import { listScriptLeaves } from "#api/customCards/suggestion/listScriptLeaves";
import { printClauseTemplate } from "#api/customCards/suggestion/printClauseTemplate";
import { splitTemplateKey } from "#api/customCards/suggestion/splitTemplateKey";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";

export function listActionExamples({ templates }: Pick<SuggestionIndex, "templates">): AiExample[] {
  const shownKinds = new Set<unknown>();
  return [...templates]
    .filter(([templateKey]) => splitTemplateKey(templateKey).hasLabels)
    .flatMap(([templateKey, { wordings }]) => {
      const template = templateKey.slice(templateKey.indexOf(":") + 1);
      return wordings.map(({ values, piece: { effects } }) => ({
        text: printClauseTemplate({ template, values: [...values] }),
        effects,
      }));
    })
    .sort((first, second) => first.text.length - second.text.length)
    .flatMap(({ text, effects }) => {
      const kinds = listScriptLeaves({ value: effects }).flatMap(({ key, value }) => (key === "kind" ? [value] : []));
      if (kinds.every((kind) => shownKinds.has(kind)) || !validateCustomScript({ effects }).isValid) {
        return [];
      }
      kinds.forEach((kind) => shownKinds.add(kind));
      const script = formatAiScript({ effects });
      return script.length < aiReadingLimits.exampleScriptMaxLength ? [{ text, script }] : [];
    });
}
