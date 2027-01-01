import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { ReplacementEvent } from "@aegis/shared/effects/ir/actions/replacement";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readAlternativeDigivolution } from "#api/customCards/suggestion/printed/readAlternativeDigivolution";
import { readAttackRedirect } from "#api/customCards/suggestion/printed/readAttackRedirect";
import { readAttackRule } from "#api/customCards/suggestion/printed/readAttackRule";
import { readDnaTreatment } from "#api/customCards/suggestion/printed/readDnaTreatment";
import { readChosenCard } from "#api/customCards/suggestion/printed/readChosenCard";
import { readDeletionLimit } from "#api/customCards/suggestion/printed/readDeletionLimit";
import { readGrantedAttack } from "#api/customCards/suggestion/printed/readGrantedAttack";
import { readGrantedChanges } from "#api/customCards/suggestion/printed/readGrantedChanges";
import { readKeywordCharge } from "#api/customCards/suggestion/printed/readKeywordCharge";
import { readLaterChange } from "#api/customCards/suggestion/printed/readLaterChange";
import { readCostChoice } from "#api/customCards/suggestion/printed/readCostChoice";
import { readPairedPlay } from "#api/customCards/suggestion/printed/readPairedPlay";
import { readMindLink } from "#api/customCards/suggestion/printed/readMindLink";
import { readNextDigivolution } from "#api/customCards/suggestion/printed/readNextDigivolution";
import { readNextPlay } from "#api/customCards/suggestion/printed/readNextPlay";
import { readPlayedDeletion } from "#api/customCards/suggestion/printed/readPlayedDeletion";
import { readPairedMoves } from "#api/customCards/suggestion/printed/readPairedMoves";
import { readPrintedAppFusion } from "#api/customCards/suggestion/printed/readPrintedAppFusion";
import { readPrintedAttack } from "#api/customCards/suggestion/printed/readPrintedAttack";
import { readPrintedCondition } from "#api/customCards/suggestion/printed/readPrintedCondition";
import { readPrintedCost } from "#api/customCards/suggestion/printed/readPrintedCost";
import { readPrintedDeckReveal } from "#api/customCards/suggestion/printed/readPrintedDeckReveal";
import { readSecurityDigivolution } from "#api/customCards/suggestion/printed/readSecurityDigivolution";
import { readSecurityPlacement } from "#api/customCards/suggestion/printed/readSecurityPlacement";
import { readSecuritySearch } from "#api/customCards/suggestion/printed/readSecuritySearch";
import { readPrintedDigivolution } from "#api/customCards/suggestion/printed/readPrintedDigivolution";
import { readPrintedHatch } from "#api/customCards/suggestion/printed/readPrintedHatch";
import { readPrintedLink } from "#api/customCards/suggestion/printed/readPrintedLink";
import { readPrintedMove } from "#api/customCards/suggestion/printed/readPrintedMove";
import { readPrintedPlacement } from "#api/customCards/suggestion/printed/readPrintedPlacement";
import { readPrintedPlay } from "#api/customCards/suggestion/printed/readPrintedPlay";
import { readPrintedPrevention } from "#api/customCards/suggestion/printed/readPrintedPrevention";
import { readPrintedProtection } from "#api/customCards/suggestion/printed/readPrintedProtection";
import { readPrintedRemoval } from "#api/customCards/suggestion/printed/readPrintedRemoval";
import { readPrintedStackMove } from "#api/customCards/suggestion/printed/readPrintedStackMove";
import { readPrintedToken } from "#api/customCards/suggestion/printed/readPrintedToken";
import { readPrintedTrigger } from "#api/customCards/suggestion/printed/readPrintedTrigger";
import { readSelfPlay } from "#api/customCards/suggestion/printed/readSelfPlay";
import { readSubjectCondition } from "#api/customCards/suggestion/printed/readSubjectCondition";
import { readWhileActions } from "#api/customCards/suggestion/printed/readWhileActions";
import { readSeatWideChange } from "#api/customCards/suggestion/printed/readSeatWideChange";
import { restateLedSource } from "#api/customCards/suggestion/printed/restateLedSource";
import { readIdentityGrant } from "#api/customCards/suggestion/printed/readIdentityGrant";
import { readSeatRule } from "#api/customCards/suggestion/printed/readSeatRule";
import { readSecurityMute } from "#api/customCards/suggestion/printed/readSecurityMute";
import { restateLastingRule } from "#api/customCards/suggestion/printed/restateLastingRule";
import { splitDescribedSelf } from "#api/customCards/suggestion/printed/splitDescribedSelf";
import { splitSharedChange } from "#api/customCards/suggestion/printed/splitSharedChange";
import type { ReadingContext } from "#api/customCards/suggestion/printed/ReadingContext";
import { SentencePart } from "#api/customCards/suggestion/SentencePart";

type Params = { part: SentencePart; clause: ClauseTemplate; context?: ReadingContext };

const { ACTION, CONDITION, CONTINUOUS_ACTION, COST, PAID_CHOICE, TRIGGER } = SentencePart;
const leads: Readonly<Partial<Record<SentencePart, RegExp>>> = {
  [CONDITION.value]: /^if (?<rest>.+)$/,
  [COST.value]: /^by (?<rest>.+)$/,
  [TRIGGER.value]: /^when(?:ever)? (?<rest>.+)$/,
};

const otherSubject =
  /(?<!\b(?:without|with no|or with) \{cards\} in )\bits (?:digivolution|link) cards\b|^(?:if|while) it (?:has|is(?! your)) /;

const targetPower = /^(?:it|that digimon) has # dp or more$/;

const costNames: Readonly<Partial<Record<ReplacementEvent, string>>> = {
  wouldBePlayed: "play",
  wouldDigivolve: "digivolution",
};

export function readPrintedPart({ part, clause, context }: Params): Action[] | undefined {
  return readFoldedPart({ part, clause: foldClause(clause), context });
}

type FoldedParams = Omit<Params, "clause"> & { clause: FoldedClause };

function readFoldedPart({ part, clause, context }: FoldedParams): Action[] | undefined {
  const subject = context?.subject;
  const isAboutSelf = subject?.isSelf || clause.text.includes("this digimon");
  const lead = leads[part];
  const rest = lead && matchFoldedClause({ clause, pattern: lead })?.rest;
  if (part === CONDITION.value && rest && subject?.sourceRef === "triggerSubject") {
    const condition = readSubjectCondition({ clause: rest, isAttacker: context?.isAttacker });
    if (condition) {
      return [{ kind: "ConditionalBranch", condition, ifTrue: [] }];
    }
  }
  if (part !== TRIGGER.value && !isAboutSelf && otherSubject.test(clause.text)) {
    return undefined;
  }
  if (part === CONDITION.value && rest && subject?.sameTarget) {
    const [value] = rest.values;
    if (typeof value === "number" && targetPower.test(rest.text)) {
      return [{ kind: "ConditionalBranch", condition: { kind: "lastTargetDpAtLeast", value }, ifTrue: [] }];
    }
  }
  if (lead) {
    return rest && readLead({ part, rest, context });
  }
  const restated = restateLedSource(clause) ?? restateLastingRule(clause);
  if (restated) {
    return readFoldedPart({ part, clause: restated, context });
  }
  const shared = splitSharedChange(clause)?.map((change) => readFoldedPart({ part, clause: change, context }));
  if (shared) {
    const known = shared.filter((actions) => actions !== undefined);
    return known.length === shared.length ? known.flat() : undefined;
  }
  const described = splitDescribedSelf(clause);
  if (described) {
    const { condition, rest: change } = described;
    const actions = readFoldedPart({ part, clause: change, context });
    return actions?.some((action) => action.condition)
      ? undefined
      : actions?.map((action) => ({ ...action, condition }) as Action);
  }
  if (part === CONTINUOUS_ACTION.value) {
    const protection = readPrintedProtection({ clause, cardPlace: context?.cardPlace });
    const lasting =
      protection ??
      readSeatWideChange({ clause, isContinuous: true }) ??
      readSeatRule(clause) ??
      readSecurityMute({ clause, isContinuous: true });
    const rule =
      lasting ??
      readAttackRule({ clause, subject, isContinuous: true }) ??
      readAlternativeDigivolution({ clause, subject }) ??
      readDeletionLimit(clause);
    return rule
      ? [rule]
      : (readLaterChange(clause) ??
          readWhileActions(clause) ??
          readIdentityGrant({ clause, subject, isContinuous: true }) ??
          readDnaTreatment(clause) ??
          readGrantedChanges({ clause, subject, isContinuous: true }));
  }
  const action =
    readReduction({ clause, event: context?.event }) ??
    readPrintedPrevention({ clause, event: subject?.isSelf ? context?.event : undefined }) ??
    readPrintedAttack({ clause, subject }) ??
    readAttackRedirect({ clause, subject }) ??
    readAttackRule({ clause, subject }) ??
    readPrintedRemoval(clause) ??
    readPrintedStackMove({ clause, subject }) ??
    readPrintedPlay({ clause, subject }) ??
    readSelfPlay({ clause, cardPlace: context?.cardPlace }) ??
    readPrintedDigivolution({ clause, subject, cardPlace: context?.cardPlace }) ??
    readPrintedAppFusion({ clause, subject }) ??
    readSeatWideChange({ clause }) ??
    readSecurityMute({ clause }) ??
    readSecurityPlacement({ clause, subject, cardPlace: context?.cardPlace }) ??
    readPrintedPlacement({ clause, subject, cardPlace: context?.cardPlace }) ??
    readPrintedLink({ clause, subject, cardPlace: context?.cardPlace }) ??
    readPrintedToken(clause) ??
    readNextDigivolution(clause) ??
    readNextPlay(clause) ??
    readPrintedHatch(clause) ??
    readMindLink(clause) ??
    readPlayedDeletion(clause) ??
    readChosenCard(clause) ??
    readPrintedMove({ clause, subject, cardPlace: context?.cardPlace });
  const actions = action
    ? [action]
    : (readGrantedAttack({ clause, subject }) ??
      readKeywordCharge({ clause, subject }) ??
      readGrantedChanges({ clause, subject }) ??
      readPairedPlay({ clause, subject }) ??
      readIdentityGrant({ clause, subject }) ??
      readPrintedDeckReveal(clause) ??
      readSecuritySearch(clause) ??
      readSecurityDigivolution(clause) ??
      readPairedMoves({ clause, read: (single) => readFoldedPart({ part, clause: single, context }) }));
  return part === ACTION.value || part === PAID_CHOICE.value ? actions : undefined;
}

type LeadParams = { part: SentencePart; rest: FoldedClause; context: ReadingContext | undefined };

function readLead({ part, rest, context }: LeadParams): Action[] | undefined {
  if (part === CONDITION.value) {
    const condition = readPrintedCondition(rest);
    return condition && [{ kind: "ConditionalBranch", condition, ifTrue: [] }];
  }
  if (part === COST.value) {
    const cost = readPrintedCost({ clause: rest, ...context });
    const costs = cost ? [cost] : readCostChoice({ clause: rest, ...context });
    return costs?.map((paid) => ({ kind: "CostGatedBlock", cost: paid, actions: [] }));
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
