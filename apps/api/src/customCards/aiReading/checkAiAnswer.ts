import type { CustomTextSection } from "@aegis/shared/customCards/CustomTextSection";
import { formatCustomScript } from "@aegis/shared/customCards/script/formatCustomScript";
import { validateCustomScript } from "@aegis/shared/customCards/script/validateCustomScript";
import { combineScriptPieces } from "#api/customCards/suggestion/combineScriptPieces";
import { placeInSection } from "#api/customCards/suggestion/placeInSection";

type Params = { answer: string; section: CustomTextSection };
type CheckedAnswer = { script: string | null } | { problems: unknown };

export function checkAiAnswer({ answer, section }: Params): CheckedAnswer {
  const { script, unsupported } = parseAnswer(answer);
  if (unsupported !== undefined) {
    return { script: null };
  }
  if (script === undefined) {
    return { problems: 'The reply is not one JSON object with the key "script" or "unsupported".' };
  }
  const validation = validateCustomScript(script, { keywordNames: [], tokenNames: [] });
  if (!validation.isValid) {
    return { problems: validation.problems };
  }
  const { effects, ...requirements } = combineScriptPieces([placeInSection({ piece: validation.script, section })]);
  const isEmpty = effects.length === 0 && Object.keys(requirements).length === 0;
  return { script: isEmpty ? null : formatCustomScript({ effects, ...requirements }) };
}

function parseAnswer(answer: string): { script?: unknown; unsupported?: unknown } {
  try {
    const parsed: unknown = JSON.parse(answer.slice(answer.indexOf("{"), answer.lastIndexOf("}") + 1));
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}
