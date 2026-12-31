import type { ReplacementAction } from "@aegis/shared/effects/ir/actions/replacement";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { Scaling } from "@aegis/shared/effects/ir/predicates/scaling";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { normalizeSentencePart } from "#api/customCards/suggestion/normalizeSentencePart";
import { readPartWordings } from "#api/customCards/suggestion/readPartWordings";
import { readSentenceActions } from "#api/customCards/suggestion/readSentenceActions";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { SentencePart } from "#api/customCards/suggestion/SentencePart";
import { type LeadingClause, splitLeadingClause } from "#api/customCards/suggestion/splitLeadingClause";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";

type Params = { clause: ClauseTemplate; sentenceParts: Pick<SuggestionIndex["sentenceParts"], "get"> };
type LimitParams = { limit: LeadingClause; sentenceParts: Params["sentenceParts"] };
type ReductionParams = { clause: ClauseTemplate; event: "wouldBePlayed" | "wouldDigivolve" };
type Wording = { template: string; amount?: unknown; filter?: Filter };

const playing = /^when this card would be played$/;
const digivolving = /^when (?:any of your|one of your|your|an?) \{cards\} would digivolve into this card$/;
const reductions = {
  wouldBePlayed: /^reduce (?:the|its|this card's) (?:play )?cost by #$/,
  wouldDigivolve: /^reduce the (?:digivolution )?cost by #$/,
} as const;
const leadingCount = /^(for each .+?),(reduce .+)$/;
const trailingCount = /^(reduce .+ by #) (for each .+)$/;
const countedCards = /^for each of (your|your opponent's) \{cards\}$/;
const countedStack = /^for each of (?:its|their) (face-down )?digivolution cards$/;
const cardOnField = /\b(?:this (?:digimon|tamer)|its?|that|they|their)\b/;
const boardConditions: ReadonlySet<string> = new Set([
  "youHave",
  "youHaveNone",
  "opponentHas",
  "opponentHasNone",
  "permanentCount",
  "zoneCount",
  "totalSecurityCount",
  "memoryAtLeast",
  "memoryAtMost",
]);

export function readCostReduction({ clause, sentenceParts }: Params): ScriptPiece | undefined {
  const occasion = splitLeadingClause(clause);
  if (occasion?.part !== SentencePart.TRIGGER.value) {
    return undefined;
  }
  const { template, filter } = readWording(occasion.lead);
  const isPlayed = playing.test(template);
  if (!isPlayed && !(digivolving.test(template) && filter?.kind?.join() === "Digimon")) {
    return undefined;
  }
  const limit = splitLeadingClause(occasion.rest);
  const limits = limit ? readLimit({ limit, sentenceParts }) : {};
  const reduction = readReduction({
    clause: limit?.rest ?? occasion.rest,
    event: isPlayed ? "wouldBePlayed" : "wouldDigivolve",
  });
  if (!limits || !reduction || (limits.cost && (reduction.scaling || !isPlayed))) {
    return undefined;
  }
  const action: ReplacementAction = isPlayed
    ? { ...reduction, ...limits, sourceFilter: { isSelfRef: true } }
    : {
        kind: "Replacement",
        event: "wouldDigivolve",
        sourceFilter: { ...filter, controller: "mine" },
        into: { isSelfRef: true },
        actions: [{ ...reduction, ...limits }],
      };
  return { effects: [{ trigger: "Static", actions: [action] }] };
}

function readLimit({ limit, sentenceParts }: LimitParams): Partial<ReplacementAction> | undefined {
  const { part, lead } = limit;
  if (part === SentencePart.TRIGGER.value || cardOnField.test(lead.template)) {
    return undefined;
  }
  const [holder] = readSentenceActions({ sentenceParts, part, clause: lead })?.actions ?? [];
  if (part === SentencePart.COST.value) {
    const cost = holder?.cost;
    return typeof cost === "object" ? { cost, optional: true, abortOnDecline: true } : undefined;
  }
  return holder?.condition && boardConditions.has(holder.condition.kind) ? { condition: holder.condition } : undefined;
}

function readReduction({ clause, event }: ReductionParams): ReplacementAction | undefined {
  const { template, amount, filter } = readWording(clause);
  const [, leading, reduced] = leadingCount.exec(template) ?? [];
  const [, alone, trailing] = trailingCount.exec(template) ?? [];
  const counted = (leading ?? trailing)?.trim();
  const scaling = counted === undefined ? undefined : readScaling({ counted, filter, event });
  const isCountRead = counted === undefined ? filter === undefined : scaling !== undefined;
  if (!isCountRead || !reductions[event].test(reduced ?? alone ?? template) || typeof amount !== "number" || !amount) {
    return undefined;
  }
  return { kind: "Replacement", event, mode: "reduceCost", amount, ...(scaling && { scaling }) };
}

type ScalingParams = Pick<ReductionParams, "event"> & { counted: string; filter?: Filter };

function readScaling({ counted, filter, event }: ScalingParams): Scaling | undefined {
  const stack = countedStack.exec(counted);
  if (stack && event === "wouldDigivolve") {
    return {
      unit: "digivolutionCards",
      per: 1,
      filter: { controllerDefault: "mine", ...(stack[1] !== undefined && { faceDown: true }) },
    };
  }
  const owner = countedCards.exec(counted)?.[1];
  return owner && filter?.kind
    ? {
        unit: "cards",
        per: 1,
        filter: { ...filter, controller: owner === "your" ? "mine" : "opponent", zone: "battleArea" },
      }
    : undefined;
}

function readWording(clause: ClauseTemplate): Wording {
  const [wording] = readPartWordings({ part: SentencePart.ACTION.value, clause });
  const { template = "", values = [], phrases = [] } = wording ?? {};
  return {
    template: normalizeSentencePart(template),
    amount: values.length === 1 ? values[0] : undefined,
    filter: phrases.length === 1 ? (JSON.parse(phrases[0]!) as Filter) : undefined,
  };
}
