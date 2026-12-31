import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { ReplacementEvent } from "@aegis/shared/effects/ir/actions/replacement";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readGrantedChanges } from "#api/customCards/suggestion/printed/readGrantedChanges";
import { readPrintedCondition } from "#api/customCards/suggestion/printed/readPrintedCondition";
import { readPrintedCost } from "#api/customCards/suggestion/printed/readPrintedCost";
import { readPrintedDeckReveal } from "#api/customCards/suggestion/printed/readPrintedDeckReveal";
import { readPrintedDigivolution } from "#api/customCards/suggestion/printed/readPrintedDigivolution";
import { readPrintedMove } from "#api/customCards/suggestion/printed/readPrintedMove";
import { readPrintedPlay } from "#api/customCards/suggestion/printed/readPrintedPlay";
import { readPrintedProtection } from "#api/customCards/suggestion/printed/readPrintedProtection";
import { readPrintedTrigger } from "#api/customCards/suggestion/printed/readPrintedTrigger";
import { readWhileActions } from "#api/customCards/suggestion/printed/readWhileActions";
import { readSeatWideChange } from "#api/customCards/suggestion/printed/readSeatWideChange";
import type { ReadingContext } from "#api/customCards/suggestion/printed/ReadingContext";
import { SentencePart } from "#api/customCards/suggestion/SentencePart";

type Params = { part: SentencePart; clause: ClauseTemplate; context?: ReadingContext };

const { ACTION, CONDITION, CONTINUOUS_ACTION, COST, PAID_CHOICE, TRIGGER } = SentencePart;
const leads: Readonly<Partial<Record<SentencePart, RegExp>>> = {
  [CONDITION.value]: /^if (?<rest>.+)$/,
  [COST.value]: /^by (?<rest>.+)$/,
  [TRIGGER.value]: /^when(?:ever)? (?<rest>.+)$/,
};

const otherSubject = /\bits (?:digivolution|link) cards\b|^(?:if|while) it (?:has|is(?! your)) /;

const costNames: Readonly<Partial<Record<ReplacementEvent, string>>> = {
  wouldBePlayed: "play",
  wouldDigivolve: "digivolution",
};

export function readPrintedPart({ part, clause: printed, context }: Params): Action[] | undefined {
  const subject = context?.subject;
  const clause = foldClause(printed);
  const isAboutSelf = subject?.isSelf || clause.text.includes("this digimon");
  if (!isAboutSelf && otherSubject.test(clause.text)) {
    return undefined;
  }
  const lead = leads[part];
  if (lead) {
    const rest = matchFoldedClause({ clause, pattern: lead })?.rest;
    const holder = rest && readLead({ part, rest });
    return holder && [holder];
  }
  if (part === CONTINUOUS_ACTION.value) {
    const protection = readPrintedProtection(clause);
    const lasting = protection ?? readSeatWideChange({ clause, isContinuous: true });
    return lasting
      ? [lasting]
      : (readWhileActions(clause) ?? readGrantedChanges({ clause, subject, isContinuous: true }));
  }
  const action =
    readReduction({ clause, event: context?.event }) ??
    readPrintedPlay(clause) ??
    readPrintedDigivolution({ clause, subject }) ??
    readSeatWideChange({ clause }) ??
    readPrintedMove({ clause, subject, cardPlace: context?.cardPlace });
  const actions = action ? [action] : (readGrantedChanges({ clause, subject }) ?? readPrintedDeckReveal(clause));
  return part === ACTION.value || part === PAID_CHOICE.value ? actions : undefined;
}

function readLead({ part, rest }: { part: SentencePart; rest: FoldedClause }): Action | undefined {
  if (part === CONDITION.value) {
    const condition = readPrintedCondition(rest);
    return condition && { kind: "ConditionalBranch", condition, ifTrue: [] };
  }
  if (part === COST.value) {
    const cost = readPrintedCost(rest);
    return cost && { kind: "CostGatedBlock", cost, actions: [] };
  }
  return readPrintedTrigger(rest);
}

type ReductionParams = { clause: FoldedClause; event: ReadingContext["event"] };

function readReduction({ clause, event }: ReductionParams): Action | undefined {
  const costName = event && costNames[event];
  const [amount] = clause.values;
  return costName &&
    typeof amount === "number" &&
    new RegExp(`^reduce (?:the|its) (?:${costName} )?cost by #$`).test(clause.text)
    ? { kind: "Replacement", event, mode: "reduceCost", amount }
    : undefined;
}
