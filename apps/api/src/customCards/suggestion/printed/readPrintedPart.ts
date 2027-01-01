import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { ReplacementEvent } from "@aegis/shared/effects/ir/actions/replacement";
import type { Scaling } from "@aegis/shared/effects/ir/predicates/scaling";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getLeavingSubject } from "#api/customCards/suggestion/printed/getLeavingSubject";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readAlternativeDigivolution } from "#api/customCards/suggestion/printed/readAlternativeDigivolution";
import { getTestedReference } from "#api/customCards/suggestion/printed/getTestedReference";
import { readAttackedPower } from "#api/customCards/suggestion/printed/readAttackedPower";
import { readAttackRedirect } from "#api/customCards/suggestion/printed/readAttackRedirect";
import { readAttackRule } from "#api/customCards/suggestion/printed/readAttackRule";
import { readDnaReward } from "#api/customCards/suggestion/printed/readDnaReward";
import { readDnaTreatment } from "#api/customCards/suggestion/printed/readDnaTreatment";
import { readChosenRemoval } from "#api/customCards/suggestion/printed/readChosenRemoval";
import { readChosenCard } from "#api/customCards/suggestion/printed/readChosenCard";
import { readDeletionLimit } from "#api/customCards/suggestion/printed/readDeletionLimit";
import { readEventCondition } from "#api/customCards/suggestion/printed/readEventCondition";
import { readGrantedAttack } from "#api/customCards/suggestion/printed/readGrantedAttack";
import { readGrantedChanges } from "#api/customCards/suggestion/printed/readGrantedChanges";
import { readHiddenZonePart } from "#api/customCards/suggestion/printed/readHiddenZonePart";
import { readKeywordCharge } from "#api/customCards/suggestion/printed/readKeywordCharge";
import { readLastWordings } from "#api/customCards/suggestion/printed/readLastWordings";
import { readLaterChange } from "#api/customCards/suggestion/printed/readLaterChange";
import { readCostChoice } from "#api/customCards/suggestion/printed/readCostChoice";
import { readPairedPlay } from "#api/customCards/suggestion/printed/readPairedPlay";
import { readLaterSelfDeletion } from "#api/customCards/suggestion/printed/readLaterSelfDeletion";
import { readAddedHandTrash } from "#api/customCards/suggestion/printed/readAddedHandTrash";
import { readLeavingPlacement } from "#api/customCards/suggestion/printed/readLeavingPlacement";
import { readMindLink } from "#api/customCards/suggestion/printed/readMindLink";
import { readNameTreatment } from "#api/customCards/suggestion/printed/readNameTreatment";
import { readNextDigivolution } from "#api/customCards/suggestion/printed/readNextDigivolution";
import { readNextPlay } from "#api/customCards/suggestion/printed/readNextPlay";
import { readPeelGuard } from "#api/customCards/suggestion/printed/readPeelGuard";
import { readPlayBan } from "#api/customCards/suggestion/printed/readPlayBan";
import { readPlayedLimit } from "#api/customCards/suggestion/printed/readPlayedLimit";
import { readPlayedDeletion } from "#api/customCards/suggestion/printed/readPlayedDeletion";
import { readPairedMoves } from "#api/customCards/suggestion/printed/readPairedMoves";
import { readPrintedAppFusion } from "#api/customCards/suggestion/printed/readPrintedAppFusion";
import { readPrintedAttack } from "#api/customCards/suggestion/printed/readPrintedAttack";
import { readPrintedCondition } from "#api/customCards/suggestion/printed/readPrintedCondition";
import { readPrintedCost } from "#api/customCards/suggestion/printed/readPrintedCost";
import { readPrintedDeckReveal } from "#api/customCards/suggestion/printed/readPrintedDeckReveal";
import { readSecurityDigivolution } from "#api/customCards/suggestion/printed/readSecurityDigivolution";
import { readSecurityPlacement } from "#api/customCards/suggestion/printed/readSecurityPlacement";
import { readRivalSecurityTrash } from "#api/customCards/suggestion/printed/readRivalSecurityTrash";
import { readSharedTrash } from "#api/customCards/suggestion/printed/readSharedTrash";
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
import { readPrintedScaling } from "#api/customCards/suggestion/printed/readPrintedScaling";
import { readPrintedStackMove } from "#api/customCards/suggestion/printed/readPrintedStackMove";
import { readPrintedToken } from "#api/customCards/suggestion/printed/readPrintedToken";
import { readPrintedTrigger } from "#api/customCards/suggestion/printed/readPrintedTrigger";
import { readShapeChange } from "#api/customCards/suggestion/printed/readShapeChange";
import { readCheckedCardPlay } from "#api/customCards/suggestion/printed/readCheckedCardPlay";
import { readEachPlay } from "#api/customCards/suggestion/printed/readEachPlay";
import { readEitherPlay } from "#api/customCards/suggestion/printed/readEitherPlay";
import { readFieldPlay } from "#api/customCards/suggestion/printed/readFieldPlay";
import { readHandTrashReward } from "#api/customCards/suggestion/printed/readHandTrashReward";
import { readLimitedPlay } from "#api/customCards/suggestion/printed/readLimitedPlay";
import { readStackLimitedPlay } from "#api/customCards/suggestion/printed/readStackLimitedPlay";
import { readLinkReduction } from "#api/customCards/suggestion/printed/readLinkReduction";
import { readRivalCardPlay } from "#api/customCards/suggestion/printed/readRivalCardPlay";
import { readSelfPlay } from "#api/customCards/suggestion/printed/readSelfPlay";
import { readSelfUse } from "#api/customCards/suggestion/printed/readSelfUse";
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
  /(?<!\b(?:without|with no|with)(?: an?)? \{cards\} in )\bits (?:digivolution|link) cards\b|^(?:if|while) it (?:ha[ds]|is(?! your)) /;

const namedGroup = /^(?!.*\bit\b).*\bth(?:at|ose) digimon\b/;

const targetCost = /^(?:its|that digimon's) play cost is # or less$/;
const targetPower = /^(?:it|that digimon) has # dp or more$/;

const costNames: Readonly<Partial<Record<ReplacementEvent, string>>> = {
  wouldBePlayed: "play",
  wouldDigivolve: "digivolution",
};

export function readPrintedPart({ part, clause, context }: Params): Action[] | undefined {
  return readFoldedPart({ part, clause: foldClause(clause), context });
}

function readTargetState({ text, values: [value] }: FoldedClause): Condition | undefined {
  if (typeof value !== "number") {
    return undefined;
  }
  if (targetCost.test(text)) {
    return { kind: "lastTargetPlayCostAtMost", value };
  }
  return targetPower.test(text) ? { kind: "lastTargetDpAtLeast", value } : undefined;
}

type FoldedParams = Omit<Params, "clause"> & { clause: FoldedClause };

function readFoldedPart({ part, clause, context }: FoldedParams): Action[] | undefined {
  const isAboutDefender = context?.defender !== undefined && /\bthat digimon\b/.test(clause.text);
  const isGroup = context?.group && namedGroup.test(clause.text) && (context.subject?.isSelf ?? true);
  const subject = (isAboutDefender && context.defender) || (isGroup && context.group) || context?.subject;
  const isAboutSelf = subject?.isSelf || clause.text.includes("this digimon");
  const lead = leads[part];
  const rest = lead && matchFoldedClause({ clause, pattern: lead })?.rest;
  if (part === CONDITION.value && rest && subject?.sourceRef === "triggerSubject") {
    const condition =
      readSubjectCondition({ clause: rest, isAttacker: context?.isAttacker }) ??
      (rest.text.includes(" the same level ") || rest.text.endsWith(" the same level")
        ? readEventCondition(rest)
        : undefined);
    if (condition) {
      return [{ kind: "ConditionalBranch", condition, ifTrue: [] }];
    }
  }
  const boundRef = subject && getTestedReference(subject);
  if (part === CONDITION.value && rest && boundRef && /^(?:it|that digimon|that tamer)\b/.test(rest.text)) {
    const power = subject.sameTarget ? readTargetState(rest) : undefined;
    const condition = power ?? readSubjectCondition({ clause: rest, boundRef });
    if (condition) {
      return [{ kind: "ConditionalBranch", condition, ifTrue: [] }];
    }
  }
  if (part !== TRIGGER.value && !isAboutSelf && otherSubject.test(clause.text)) {
    return undefined;
  }
  if (part === CONDITION.value && rest && subject?.sameTarget) {
    const condition = readTargetState(rest);
    if (condition) {
      return [{ kind: "ConditionalBranch", condition, ifTrue: [] }];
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
    const protection = readPrintedProtection({ clause, ...context });
    const lasting =
      protection ??
      readSeatWideChange({ clause, isContinuous: true }) ??
      readPlayBan({ clause, isContinuous: true }) ??
      readSeatRule(clause) ??
      readSecurityMute({ clause, isContinuous: true });
    const rule =
      lasting ??
      readAttackRule({ clause, subject, isContinuous: true }) ??
      readAlternativeDigivolution({ clause, subject }) ??
      readDeletionLimit(clause) ??
      readNameTreatment(clause) ??
      readHandTrashReward(clause) ??
      readLinkReduction(clause);
    return rule
      ? [rule]
      : (readLaterChange(clause) ??
          readWhileActions(clause) ??
          readIdentityGrant({ clause, subject, isContinuous: true }) ??
          readDnaTreatment(clause) ??
          readDnaReward(clause) ??
          readGrantedChanges({ clause, subject, isContinuous: true }));
  }
  const isAboutUnknownAttacker = !context?.isAttacker && clause.text.includes("onto the attacking ");
  const action =
    (context?.isOtherLeaving && context.event === "wouldLeavePlay" ? readLeavingPlacement(clause) : undefined) ??
    (context?.watched === "whenEffectAddsToOpponentHand" ? readAddedHandTrash(clause) : undefined) ??
    readReduction({ clause, event: context?.event }) ??
    readDeletedCostReduction({ clause, event: context?.event }) ??
    readPrintedPrevention({
      clause,
      event: subject?.isSelf || context?.hasUnclearSubject ? context?.event : undefined,
      isAnotherCard: context?.hasUnclearSubject,
    }) ??
    readPrintedAttack({ clause, subject }) ??
    readAttackRedirect({ clause, subject }) ??
    readAttackRule({ clause, subject }) ??
    readPrintedRemoval(clause) ??
    readChosenRemoval({ clause, subject }) ??
    readShapeChange({ clause, subject }) ??
    readPrintedStackMove({ clause, subject }) ??
    readPrintedPlay({ clause, subject: getLeavingSubject(context) ?? subject }) ??
    readStackLimitedPlay(clause) ??
    readLimitedPlay({ clause, subject, isAttacker: context?.isAttacker }) ??
    readFieldPlay({ clause, subject }) ??
    readRivalCardPlay(clause) ??
    readEachPlay(clause) ??
    readEitherPlay({ clause, subject, isAttacker: context?.isAttacker }) ??
    readCheckedCardPlay(clause) ??
    readSelfPlay({ clause, cardPlace: context?.cardPlace, isInSecurity: context?.isInSecurity }) ??
    readSelfUse({ clause, cardPlace: context?.cardPlace }) ??
    readPrintedDigivolution({ clause, subject, cardPlace: context?.cardPlace }) ??
    readPrintedAppFusion({ clause, subject }) ??
    readSeatWideChange({ clause }) ??
    readPlayBan({ clause }) ??
    readPlayedLimit({ clause, subject }) ??
    readSecurityMute({ clause }) ??
    readSecurityPlacement({ clause, subject: getLeavingSubject(context) ?? subject, cardPlace: context?.cardPlace }) ??
    readPrintedPlacement({ clause, subject, cardPlace: context?.cardPlace }) ??
    readPrintedLink({ clause, subject, cardPlace: context?.cardPlace }) ??
    readPrintedToken(clause) ??
    readNextDigivolution(clause) ??
    readNextPlay(clause) ??
    readPrintedHatch(clause) ??
    readMindLink(clause) ??
    readPlayedDeletion(clause) ??
    readLaterSelfDeletion({ clause, cardPlace: context?.cardPlace }) ??
    readChosenCard(clause) ??
    readPrintedMove({ clause, subject, cardPlace: context?.cardPlace });
  const actions = action
    ? [action]
    : (readGrantedAttack({ clause, subject }) ??
      readKeywordCharge({ clause, subject }) ??
      readGrantedChanges({ clause, subject }) ??
      readPeelGuard({ clause, subject }) ??
      readPairedPlay({ clause, subject }) ??
      readIdentityGrant({ clause, subject }) ??
      (isAboutUnknownAttacker ? undefined : readPrintedDeckReveal(clause)) ??
      readHiddenZonePart({ clause, subject }) ??
      readSecuritySearch(clause) ??
      readRivalSecurityTrash(clause) ??
      readSharedTrash(clause) ??
      readSecurityDigivolution(clause) ??
      readLastWordings({ clause, subject, leaving: getLeavingSubject(context), cardPlace: context?.cardPlace }) ??
      readPairedMoves({ clause, read: (single) => readFoldedPart({ part, clause: single, context }) }));
  return part === ACTION.value || part === PAID_CHOICE.value ? actions : undefined;
}

type LeadParams = { part: SentencePart; rest: FoldedClause; context: ReadingContext | undefined };

function readLead({ part, rest, context }: LeadParams): Action[] | undefined {
  if (part === CONDITION.value) {
    const isFirstAction = !context?.subject && !context?.hasUnclearSubject;
    const condition = readPrintedCondition(rest) ?? (isFirstAction ? readAttackedPower(rest) : undefined);
    return condition && [{ kind: "ConditionalBranch", condition, ifTrue: [] }];
  }
  if (part === COST.value) {
    const cost = readPrintedCost({ clause: rest, ...context });
    const costs = cost ? [cost] : readCostChoice({ clause: rest, ...context });
    return costs?.map((paid) => ({ kind: "CostGatedBlock", cost: paid, actions: [] }));
  }
  return readPrintedTrigger(rest);
}

function readDeletedCostReduction({ clause, event }: ReductionParams): Action | undefined {
  const printed = matchFoldedClause({
    clause,
    pattern:
      /^reduce (?:the|its) play cost by the (?:deleted (?<named>\{cards\})'s play cost|play cost of the deleted (?<cards>\{cards\}))$/,
  });
  const [filter] = (printed?.named ?? printed?.cards)?.filters ?? [];
  return event === "wouldBePlayed" && filter && JSON.stringify(filter) === '{"kind":["Digimon"]}'
    ? ({
        kind: "CostModifier",
        mode: "reduce",
        costType: "play",
        amount: null,
        dynamicFrom: "deletedDigimonPlayCost",
      } as Action)
    : undefined;
}

type ReductionParams = { clause: FoldedClause; event: ReadingContext["event"] };

function readReduction({ clause, event }: ReductionParams): Action | undefined {
  const costName = event && costNames[event];
  const pattern = new RegExp(
    `^(?<optional>you may )?(?:further )?(?<verb>reduce|increase) (?:(?:the|its|their) (?:(?:${costName}|play or digivolution) )?costs?|it) by (?<amount>#)(?<count> for (?:each|every) .+)?$`,
  );
  const printed = costName ? matchFoldedClause({ clause, pattern }) : undefined;
  const amount = printed?.amount?.values[0];
  const isIncrease = printed?.verb?.text === "increase";
  const counted = printed?.count && readPrintedScaling(trimStart(printed.count));
  const isPerNewColor = event === "wouldDigivolve" && printed?.count?.text === " for each of that card's colors";
  const scaling: Scaling | undefined = isPerNewColor
    ? { per: 1, filter: { controllerDefault: "mine" }, unit: "colors" }
    : counted;
  const isClear =
    !printed?.count || isPerNewColor || (counted && counted.unit !== "colors" && !/\bits\b/.test(printed.count.text));
  return event && printed && typeof amount === "number" && isClear && (!isIncrease || event === "wouldDigivolve")
    ? {
        kind: "Replacement",
        event,
        mode: isIncrease ? "increaseCost" : "reduceCost",
        amount,
        ...(scaling && { scaling }),
        ...(printed.optional && { optional: true }),
      }
    : undefined;
}

function trimStart(clause: FoldedClause): FoldedClause {
  return { ...clause, text: clause.text.trimStart() };
}
