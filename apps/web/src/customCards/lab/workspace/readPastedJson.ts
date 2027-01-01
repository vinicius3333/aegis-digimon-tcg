import { customCardLimits } from "@aegis/shared/customCards/customCardLimits";
import { getCustomScriptRules, type CustomScriptSet } from "@aegis/shared/customCards/getCustomScriptRules";
import { parseCustomCardFacts } from "@aegis/shared/customCards/parseCustomCardFacts";
import type { CustomScriptProblem } from "@aegis/shared/customCards/script/CustomScriptProblem";
import type { CustomScriptRules } from "@aegis/shared/customCards/script/CustomScriptRules";
import { customScriptLimits } from "@aegis/shared/customCards/script/customScriptLimits";
import { getUtf8Length } from "@aegis/shared/customCards/script/getUtf8Length";
import { parseJsonWithPositions } from "@aegis/shared/customCards/script/parseJsonWithPositions";
import { validateCustomScriptText } from "@aegis/shared/customCards/script/validateCustomScriptText";
import { hasScriptBehavior } from "@/customCards/editor/effects/hasScriptBehavior";
import { createPastedCardKeys } from "@/customCards/lab/workspace/createPastedCardKeys";
import type { PastedCard } from "@/customCards/lab/workspace/PastedCard";
import type { PastedCards } from "@/customCards/lab/workspace/PastedCards";

type Params = { text: string; set: CustomScriptSet };
type ScriptParams = { script: unknown; rules: CustomScriptRules };

function requirePrintableJson(value: unknown): void {
  JSON.stringify(value, null, 2);
}

function parseJson(text: string): { value: unknown } | { problem: CustomScriptProblem } {
  try {
    const value = JSON.parse(text) as unknown;
    requirePrintableJson(value);
    return { value };
  } catch {
    const parsed = parseJsonWithPositions(text);
    return parsed.isParsed ? { value: parsed.value } : { problem: parsed.problem };
  }
}

function readCard(source: unknown) {
  if (typeof source !== "object" || source === null) {
    return { source, name: "", script: undefined, parsed: parseCustomCardFacts(source) };
  }
  const { script, ...facts } = source as Record<string, unknown>;
  return {
    source,
    name: typeof facts.name === "string" ? facts.name : "",
    script: script ?? undefined,
    parsed: parseCustomCardFacts(facts),
  };
}

function readScript({ script, rules }: ScriptParams): Pick<PastedCard, "script" | "scriptProblems"> {
  const text = typeof script === "string" ? script : JSON.stringify(script, null, 2);
  const validation = validateCustomScriptText(text, rules);
  if (!validation.isValid) {
    return { script: text, scriptProblems: validation.problems };
  }
  return hasScriptBehavior(validation.script) ? { script: validation.text } : {};
}

export function readPastedJson({ text, set }: Params): PastedCards | undefined {
  if (getUtf8Length(text) > customCardLimits.pastedCardsJsonMaxBytes) {
    return undefined;
  }
  const json = parseJson(text);
  if ("problem" in json) {
    return { cards: [], unreadLines: [], remainingTexts: [], jsonProblem: json.problem };
  }
  const readCards = (Array.isArray(json.value) ? json.value : [json.value]).map(readCard);
  const rules = getCustomScriptRules({
    keywords: set.keywords,
    cards: [...set.cards, ...readCards.flatMap(({ parsed }) => (parsed.ok ? [{ facts: parsed.facts }] : []))],
  });
  const getKey = createPastedCardKeys();
  const completeCards: PastedCard[] = [];
  const refusedCards: PastedCard[] = [];
  const refusedSources: unknown[] = [];
  for (const { source, name, script, parsed } of readCards) {
    const card = { key: getKey(name), missingFields: [], unplacedLines: [] };
    const scripted = script === undefined ? {} : readScript({ script, rules });
    const isScriptTooLong = (scripted.script?.length ?? 0) > customScriptLimits.textMaxLength;
    if (parsed.ok && !isScriptTooLong) {
      completeCards.push({ ...card, facts: parsed.facts, completeFacts: parsed.facts, ...scripted });
      continue;
    }
    const refusedPaths = parsed.ok
      ? ["script"]
      : [...new Set(parsed.problems.map(({ path }) => path.join(".") || "{}"))];
    refusedCards.push({
      ...card,
      facts: name === "" ? {} : { name },
      refusedPaths,
      ...(isScriptTooLong && { scriptProblems: scripted.scriptProblems }),
    });
    refusedSources.push(source);
  }
  return {
    cards: [...refusedCards, ...completeCards],
    unreadLines: [],
    remainingTexts: refusedSources.length > 0 ? [JSON.stringify(refusedSources, null, 2)] : [],
  };
}
