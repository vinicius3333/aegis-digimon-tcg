import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { effectReference } from "#api/customCards/suggestion/effectReference";
import { type BodyActions, findBodyActions } from "#api/customCards/suggestion/findBodyActions";
import { getSentencePartKey } from "#api/customCards/suggestion/getSentencePartKey";
import { hideQuotedText } from "#api/customCards/suggestion/hideQuotedText";
import { isChoice } from "#api/customCards/suggestion/isChoice";
import { looselyScriptedLead } from "#api/customCards/suggestion/looselyScriptedLead";
import { normalizeSentencePart } from "#api/customCards/suggestion/normalizeSentencePart";
import { applyLimitChange } from "#api/customCards/suggestion/printed/applyLimitChange";
import { restateCountedMove } from "#api/customCards/suggestion/printed/restateCountedMove";
import { restateRepeatedCount } from "#api/customCards/suggestion/printed/restateRepeatedCount";
import { applyScaling } from "#api/customCards/suggestion/printed/applyScaling";
import { bindCountedMoves } from "#api/customCards/suggestion/printed/bindCountedMoves";
import { bindCountedPronoun } from "#api/customCards/suggestion/printed/bindCountedPronoun";
import { bindCountedSubject } from "#api/customCards/suggestion/printed/bindCountedSubject";
import { bindPaidDeletion } from "#api/customCards/suggestion/printed/bindPaidDeletion";
import { bindPaidOutcome } from "#api/customCards/suggestion/printed/bindPaidOutcome";
import { bindComparedCards } from "#api/customCards/suggestion/printed/bindComparedCards";
import { bindChosenReturn } from "#api/customCards/suggestion/printed/bindChosenReturn";
import { bindReturnedColors } from "#api/customCards/suggestion/printed/bindReturnedColors";
import { bindTestedTarget } from "#api/customCards/suggestion/printed/bindTestedTarget";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import { getChosenSubject } from "#api/customCards/suggestion/printed/getChosenSubject";
import { getHeldSelf } from "#api/customCards/suggestion/printed/getHeldSelf";
import { capSecurity } from "#api/customCards/suggestion/printed/capSecurity";
import { costMarks } from "#api/customCards/suggestion/printed/costMarks";
import { inheritUsualTerms } from "#api/customCards/suggestion/printed/inheritUsualTerms";
import { joinCostChoice } from "#api/customCards/suggestion/printed/joinCostChoice";
import { inheritDuration } from "#api/customCards/suggestion/printed/inheritDuration";
import { joinGrantedKeywords } from "#api/customCards/suggestion/printed/joinGrantedKeywords";
import { settleReductions } from "#api/customCards/suggestion/printed/settleReductions";
import { keepPreventedCard } from "#api/customCards/suggestion/printed/keepPreventedCard";
import { gatherLeavingCards } from "#api/customCards/suggestion/printed/gatherLeavingCards";
import { grantEffect } from "#api/customCards/suggestion/printed/grantEffect";
import { hasSharedCondition } from "#api/customCards/suggestion/printed/hasSharedCondition";
import { laterCondition } from "#api/customCards/suggestion/printed/laterCondition";
import { getLeadContext } from "#api/customCards/suggestion/printed/getLeadContext";
import { getOutcomeCondition } from "#api/customCards/suggestion/printed/getOutcomeCondition";
import type { ReadingContext } from "#api/customCards/suggestion/printed/ReadingContext";
import { readPrintedPart } from "#api/customCards/suggestion/printed/readPrintedPart";
import { readGrantTargets } from "#api/customCards/suggestion/printed/readGrantTargets";
import { readBattleEndDigivolution } from "#api/customCards/suggestion/printed/readBattleEndDigivolution";
import { readSecuritySearch } from "#api/customCards/suggestion/printed/readSecuritySearch";
import { repeatAction } from "#api/customCards/suggestion/printed/repeatAction";
import { restateActedCost } from "#api/customCards/suggestion/printed/restateActedCost";
import { restatePaidCount } from "#api/customCards/suggestion/printed/restatePaidCount";
import { restateChosenTarget } from "#api/customCards/suggestion/printed/restateChosenTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";
import { splitScaledClause } from "#api/customCards/suggestion/printed/splitScaledClause";
import { shareChoice } from "#api/customCards/suggestion/printed/shareChoice";
import { splitActedLead } from "#api/customCards/suggestion/printed/splitActedLead";
import { gateLastingAction } from "#api/customCards/suggestion/printed/gateLastingAction";
import { splitDelayedEnd } from "#api/customCards/suggestion/printed/splitDelayedEnd";
import { gatePaidChain } from "#api/customCards/suggestion/printed/gatePaidChain";
import { splitBattleEnd } from "#api/customCards/suggestion/printed/splitBattleEnd";
import { splitChoices } from "#api/customCards/suggestion/printed/splitChoices";
import { type Fallback, splitFallback } from "#api/customCards/suggestion/printed/splitFallback";
import { splitGrantedChange } from "#api/customCards/suggestion/printed/splitGrantedChange";
import { splitGrantedEffect } from "#api/customCards/suggestion/printed/splitGrantedEffect";
import { splitInstead } from "#api/customCards/suggestion/printed/splitInstead";
import { splitOtherwise } from "#api/customCards/suggestion/printed/splitOtherwise";
import { splitPaidInstead } from "#api/customCards/suggestion/printed/splitPaidInstead";
import { splitJoinedChanges } from "#api/customCards/suggestion/printed/splitJoinedChanges";
import { splitLimitChange } from "#api/customCards/suggestion/printed/splitLimitChange";
import { splitRepeat } from "#api/customCards/suggestion/printed/splitRepeat";
import { splitBlockTail } from "#api/customCards/suggestion/printed/splitBlockTail";
import { type SecurityLook, splitSecurityLook } from "#api/customCards/suggestion/printed/splitSecurityLook";
import { splitSecurityPeek } from "#api/customCards/suggestion/printed/splitSecurityPeek";
import { raisePaidBudget } from "#api/customCards/suggestion/printed/raisePaidBudget";
import { splitPaidBudget } from "#api/customCards/suggestion/printed/splitPaidBudget";
import { weighDeletedTarget } from "#api/customCards/suggestion/printed/weighDeletedTarget";
import { splitSecurityCap } from "#api/customCards/suggestion/printed/splitSecurityCap";
import { splitSentences } from "#api/customCards/suggestion/printed/splitSentences";
import { splitTrailingCondition } from "#api/customCards/suggestion/printed/splitTrailingCondition";
import { splitWhileLead } from "#api/customCards/suggestion/printed/splitWhileLead";
import { splitWhileTail } from "#api/customCards/suggestion/printed/splitWhileTail";
import { watchBattleEnd } from "#api/customCards/suggestion/printed/watchBattleEnd";
import { printedDurations } from "#api/customCards/suggestion/printedDurations";
import { readContinuousActions } from "#api/customCards/suggestion/readContinuousActions";
import { readDnaAction } from "#api/customCards/suggestion/readDnaAction";
import { readLevelAdjustment } from "#api/customCards/suggestion/readLevelAdjustment";
import { readPartWordings } from "#api/customCards/suggestion/readPartWordings";
import { readPrintedAction } from "#api/customCards/suggestion/readPrintedAction";
import { readPrintedWatcher } from "#api/customCards/suggestion/readPrintedWatcher";
import { readRepeatedAction } from "#api/customCards/suggestion/readRepeatedAction";
import { readSecurityChoice } from "#api/customCards/suggestion/readSecurityChoice";
import { SentencePart } from "#api/customCards/suggestion/SentencePart";
import { shareSubject } from "#api/customCards/suggestion/shareSubject";
import { splitClauseChain } from "#api/customCards/suggestion/splitClauseChain";
import { splitJoinedActions } from "#api/customCards/suggestion/splitJoinedActions";
import { type LeadingClause, splitLeadingClause } from "#api/customCards/suggestion/splitLeadingClause";
import { splitLeadingDuration } from "#api/customCards/suggestion/splitLeadingDuration";
import { splitPaidTail } from "#api/customCards/suggestion/splitPaidTail";
import { splitRevealBlock } from "#api/customCards/suggestion/splitRevealBlock";
import { splitRevealMiddle } from "#api/customCards/suggestion/splitRevealMiddle";
import { suggestionLimits } from "#api/customCards/suggestion/suggestionLimits";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";

type Params = {
  sentenceParts: Pick<SuggestionIndex["sentenceParts"], "get">;
  part: SentencePart;
  clause: ClauseTemplate;
  context?: ReadingContext;
  isOption?: boolean;
  isWholeSentence?: boolean;
  isRestated?: boolean;
};
type ReadParams = Params & { budget: { remaining: number } };

const boundToWholeSentence = new RegExp(`${effectReference}|\\binstead\\b`);
const unclearKinds = /\ba digimon and tamer\b/;
const lastingChange = /\b(?:gets?|gains?) ?[<+-]|\bcan't\b(?!(?<=^it can't) digivolve(?: to level #)?$)/;
const statedDuration = /\b(?:for (?:the turn|this attack)|until|during|while|next unsuspend phase|and attacks?$)\b/;
const laterLead = `[.>](?:then\\b|[^<.]*\\bthen,)|_ ?then\\b|${laterCondition}`;
const laterSentence = new RegExp(`${laterLead}|\\.(?=.)`);
const unrelatedSentence = new RegExp(`${laterLead}|\\.(?=.)(?!(?:it|that digimon) )`);
const playedReference =
  /^(?:if [^,]+,)?(?:it|that digimon) |^at the next end of your opponent's turn,(?:return|delete) (?:it|that digimon)\b|^activate (?:all (?:of )?)?the ?\[[^\]]+\] ?effects of the (?:digimon this effect played|played digimon)$|^(?:you may )?(?:change|switch) the [a-z ]{1,40} to that digimon$/;
const digivolvedReference = /\bthat digimon\b|^it |^(?:you may )?place this card as its /;
const playedHost =
  /^(?:you may )?place [^.]+ as (?:its|that digimon's|the played digimon's) (?:top|bottom) digivolution cards?$/;
const underPlayed =
  /^(?:you may )?place [^.]+ (?:under (?:that|the played) (?:digimon|tamer)|as (?:that|the played) (?:digimon|tamer)'s (?:top|bottom) digivolution cards?)$/;
const hostReference = /^(?:if [^,]+,)?(?:(?:it|that digimon) |(?:un)?suspend (?:it|that digimon)$)/;
const borrowedFromPlaced = /^activate # ?\[[^\]]+\] ?effects? of that (?:card|digimon) as /;
const scaledReference = /^(?:they|those digimon) (?:can't|don't) unsuspend\b/;
const followedPlay =
  /^(?:you may )?play [^.]+(?:\.(?:then, ?)?(?:it |that digimon |at [^.,]+,(?:delete the just played|return (?:it|that digimon)) )[^.]+)+\.?$/;
const sparedDeletion =
  /^your opponent chooses # of their [^.]+\.delete all of their [^.]+ other than the chosen [^.]+$/;
const blockPaidKinds: ReadonlySet<Action["kind"]> = new Set([
  "AddDPFromTrashedCard",
  "AppFuse",
  "Battle",
  "DisableSecurityEffect",
  "Hatch",
  "MindLink",
  "ModifySecurityDP",
  "Recover",
  "SetMemory",
  "StackTrashLock",
]);
const branchedKinds: ReadonlySet<Action["kind"]> = new Set(["ActivateForeignEffect", "AppFuse", "MindLink"]);
const ownOutcomes: ReadonlySet<Condition["kind"]> = new Set(["ifThisEffectActed", "ifThisEffectDigivolved"]);
const paidCardLook = /"sameColorAsLastDeleted":/;
const subjectlessKinds: ReadonlySet<Action["kind"]> = new Set(["Draw", "GainMemory"]);
const conditionalSearch =
  /^if [^.:・"]{1,200}?,(?:you may )?search your security stack\b[^"・]*\bshuffle your security stack(?:\.if this effect digivolved,[^.]+)?$/;
const searchedDigivolution =
  /^(?:you may )?search your security stack\b[^"・]*\bshuffle your security stack\.if this effect digivolved,[^.]+$/;
const sharedLead = /^(?:while|for (?:each|every))\b|\bwhile [^,]*$/;
const trailingDuration = new RegExp(`(?:${Object.keys(printedDurations).join("|")})$`);
const { ACTION, CONTINUOUS_ACTION, PAID_CHOICE, TRIGGER, CONDITION, COST } = SentencePart;

export function readSentenceActions(params: Params): BodyActions | undefined {
  const clause = restateRepeatedCount(params.clause);
  const counted = restateCountedMove(clause);
  const budget = { remaining: suggestionLimits.partAttemptsMax };
  const isCounted = counted.template !== clause.template;
  const found =
    readParts({ ...params, clause, budget }) ??
    (isCounted ? readParts({ ...params, clause: counted, budget }) : undefined);
  const compared = found && bindComparedCards(found);
  const moved = compared && bindCountedMoves(compared.actions);
  const tested = moved && bindTestedTarget(moved);
  const actions = tested && bindReturnedColors(tested);
  return actions && !placesUnknownOption(actions) ? { ...found, actions } : undefined;
}

function placesUnknownOption(actions: readonly Action[]): boolean {
  const script = JSON.stringify(actions);
  return script.includes('"lastOptionUsed"') && !script.includes('"UseOptionWithoutCost"');
}

function readParts({ isWholeSentence, isRestated, ...params }: ReadParams): BodyActions | undefined {
  const { budget, part, clause } = params;
  const { template } = clause;
  if (budget.remaining <= 0) {
    return undefined;
  }
  budget.remaining -= 1;
  const known = findPart({ ...params, isWholeSentence, isRestated });
  if (known) {
    return known;
  }
  const isAction = part === ACTION.value;
  const readBase = (base: ClauseTemplate) => findPart({ ...params, clause: base });
  const repeat = isAction ? splitRepeat(clause) : undefined;
  if (repeat) {
    const base = readParts({ ...params, clause: repeat.base });
    const actions = base && repeatAction({ repeat, actions: base.actions });
    if (actions) {
      return { ...base, actions };
    }
  }
  if (isAction && template.startsWith("activate the effect below")) {
    return readRepeatedAction({ clause, read: readBase });
  }
  const searched = isAction && isWholeSentence ? readSecurityChoice(clause) : undefined;
  if (searched) {
    return { actions: searched, cardIds: [] };
  }
  if (isAction && template.endsWith("this effect's level maximum")) {
    const adjusted = readLevelAdjustment({ clause, read: readBase });
    if (adjusted) {
      return adjusted;
    }
  }
  const choices = isAction ? splitChoices(clause) : undefined;
  if (choices) {
    return readChoices({ ...params, choices });
  }
  const middle = isAction ? splitRevealMiddle(clause) : undefined;
  const reveal = isAction ? splitRevealBlock(clause) : undefined;
  const revealed =
    (middle && readChain({ ...params, chain: middle })) ??
    (reveal?.rest && readChain({ ...params, chain: [reveal.block, reveal.rest] }));
  if (revealed) {
    return revealed;
  }
  const isLasting = part === CONTINUOUS_ACTION.value;
  const structured = isAction
    ? readStructure(params)
    : ((isLasting ? readGranted(params) : undefined) ?? readWatchedLimit(params));
  const scaled = structured ?? (isAction || isLasting ? readScaled(params) : undefined);
  if (scaled) {
    return scaled;
  }
  const visible = hideQuotedText(template);
  if (boundToWholeSentence.test(visible) && !conditionalSearch.test(template)) {
    const watched = isAction || isLasting ? splitLeadingClause(clause) : undefined;
    const isOffered = isAction && watched?.part === COST.value && splitChoices(watched.rest) !== undefined;
    return watched && (isOffered || (isLasting && watched.part === TRIGGER.value))
      ? readLeading({ ...params, leading: watched })
      : undefined;
  }
  const isQuoted = visible !== template && !laterSentence.test(visible);
  const chain =
    isQuoted || hasCostLead(clause) || conditionalSearch.test(template)
      ? undefined
      : (splitPaidTail(clause) ??
        splitBlockTail(clause) ??
        splitClauseChain(clause) ??
        (isAction || isLasting ? splitSentences(clause) : undefined));
  if (chain) {
    return readChain({ ...params, chain });
  }
  const held = isLasting ? (splitWhileLead(clause) ?? splitWhileTail(clause)) : undefined;
  if (held) {
    return readWhile({ ...params, leading: held });
  }
  const timed = splitLeadingDuration(clause);
  if (timed) {
    const { duration, rest } = timed;
    return readParts({ ...params, clause: { ...rest, template: `${rest.template} ${duration}` } });
  }
  const leading = splitLeadingClause(clause);
  if (leading) {
    return readLeading({ ...params, leading }) ?? readActed({ ...params, leading });
  }
  const trailing = isAction ? splitTrailingCondition(clause) : undefined;
  if (trailing) {
    return readLeading({ ...params, leading: trailing });
  }
  return isQuoted ? undefined : readJoined(params);
}

function readStructure(params: ReadParams): BodyActions | undefined {
  const { clause, context } = params;
  const chosen = restateChosenTarget(clause);
  if (chosen) {
    return readParts({ ...params, clause: chosen });
  }
  const ended = params.isOption ? undefined : splitBattleEnd({ clause, cardPlace: context?.cardPlace });
  if (ended) {
    const evolved = readBattleEndDigivolution(ended);
    const later = evolved ? { actions: [evolved], cardIds: [] } : readParts({ ...params, clause: ended });
    return later && { ...later, actions: [watchBattleEnd(later.actions)] };
  }
  const delayed = splitDelayedEnd(clause);
  if (delayed) {
    const later = readParts({ ...params, clause: delayed });
    const [effect, ...others] = later?.actions ?? [];
    return later && effect && others.length === 0
      ? { ...later, actions: [{ kind: "DelayedEffect", trigger: "nextEndOfOpponentTurn", effect }] }
      : undefined;
  }
  const peek = splitSecurityPeek(clause);
  if (peek) {
    return readPeek({ ...params, peek });
  }
  const look = splitSecurityLook(clause);
  if (look) {
    return readLook({ ...params, look });
  }
  const fallback = splitFallback(clause);
  if (fallback) {
    const later = splitFallback({ ...clause, linkStart: fallback.first.template.length });
    return readFallback({ ...params, fallback }) ?? (later && readFallback({ ...params, fallback: later }));
  }
  const limit = splitLimitChange(clause);
  if (limit) {
    return readLimit({ ...params, limit });
  }
  const capped = splitSecurityCap(clause);
  if (capped) {
    const usual = readParts({ ...params, clause: capped.base });
    const actions = usual && capSecurity({ actions: usual.actions, maxSecurity: capped.maxSecurity });
    return actions && { ...usual, actions };
  }
  const raised = splitPaidBudget(clause);
  if (raised) {
    const usual = readParts({ ...params, clause: raised.base });
    const paid = usual && readLead({ ...params, part: COST.value, clause: raised.cost });
    const cost = paid?.actions.length === 1 ? paid.actions[0]?.cost : undefined;
    const actions =
      typeof cost === "object"
        ? raisePaidBudget({ actions: usual?.actions ?? [], cost, amount: raised.amount })
        : undefined;
    return usual && actions && { ...usual, actions };
  }
  const instead = splitInstead(clause);
  if (instead) {
    const condition = readLead({ ...params, part: CONDITION.value, clause: instead.condition });
    const usual = readParts({ ...params, clause: instead.usual });
    const isAboutLead = condition !== undefined && !usual?.actions.some((action) => "target" in action);
    const replaced = readParts({
      ...params,
      clause: inheritUsualTerms(instead),
      context: isAboutLead ? getLeadContext({ lead: instead.condition, actions: condition.actions, context }) : context,
    });
    const isOfferedSwap =
      replaced?.actions.length === 1 &&
      replaced.actions[0]?.optional &&
      (!usual?.actions[0]?.optional || [...usual.actions, ...replaced.actions].every(isFreeOffer));
    const join = isOfferedSwap ? joinChoice : joinBranches;
    const joined = condition && usual && replaced && join({ condition, usual, replaced });
    const before = instead.before && readParts({ ...params, clause: instead.before });
    return instead.before ? joinParts([before, joined]) : joined;
  }
  const alternative = splitOtherwise(clause);
  if (alternative) {
    const condition = readLead({ ...params, part: CONDITION.value, clause: alternative.condition });
    const [replaced, usual] = [alternative.met, alternative.unmet].map((part) =>
      readParts({ ...params, clause: part }),
    );
    return condition?.part === CONDITION.value && usual && replaced
      ? joinBranches({ condition, usual, replaced })
      : undefined;
  }
  const paidInstead = splitPaidInstead(clause);
  if (paidInstead) {
    return readPaidInstead({ ...params, paidInstead });
  }
  const acted = splitActedLead(clause);
  if (acted) {
    const { actions, condition } = acted;
    const rest = readParts({ ...params, clause: acted.rest });
    return rest && !(condition && rest.actions.some((action) => action.condition))
      ? {
          ...rest,
          actions: [...actions, ...(condition ? applyCondition({ condition, actions: rest.actions }) : rest.actions)],
        }
      : undefined;
  }
  return readGranted(params);
}

type PeekParams = ReadParams & { peek: NonNullable<ReturnType<typeof splitSecurityPeek>> };

function readPeek({ peek: { added }, ...params }: PeekParams): BodyActions | undefined {
  const gained = added ? readParts({ ...params, clause: added }) : { actions: [], cardIds: [] };
  return (
    gained && {
      ...gained,
      actions: [
        {
          kind: "SecurityManipulation",
          op: "lookAndMayAddToHand",
          controller: "mine",
          ...(added && { ifAddedToHand: gained.actions }),
        },
      ],
    }
  );
}

type LookParams = ReadParams & { look: SecurityLook };

function readLook({ look: { before, branches, after }, ...params }: LookParams): BodyActions | undefined {
  const found = branches.map(({ condition, rest }) => {
    const read = readParts({ ...params, clause: rest });
    return read?.actions.some((action) => action.condition)
      ? undefined
      : read && { ...read, actions: applyCondition({ condition, actions: read.actions }) };
  });
  return joinParts([{ actions: before, cardIds: [] }, ...found, { actions: after, cardIds: [] }]);
}

function readGranted(params: ReadParams): BodyActions | undefined {
  const { part, clause, context } = params;
  const changes = splitGrantedChange(clause);
  if (changes) {
    return readChain({ ...params, chain: changes, isOneSentence: true });
  }
  const granted = splitGrantedEffect(clause);
  const targets = granted && readGrantTargets({ clause: granted.target, subject: context?.subject });
  if (!targets || (part === ACTION.value) !== (granted.duration !== undefined)) {
    return undefined;
  }
  const { trigger, body, libraryName, duration } = granted;
  const cardPlace = trigger === "onDeletionOf" ? CardPlace.TRASH.value : undefined;
  const gained = trigger
    ? readParts({ ...params, part: ACTION.value, clause: body, context: { subject: selfTarget, cardPlace } })
    : undefined;
  const actions = targets
    .map((target) => grantEffect({ target, trigger, actions: gained?.actions, libraryName, duration }))
    .filter((action) => action !== undefined);
  return actions.length === targets.length ? { actions, cardIds: gained?.cardIds ?? [] } : undefined;
}

function readScaled({ context, ...params }: ReadParams): BodyActions | undefined {
  const split = splitScaledClause(params.clause);
  const isAboutSelf =
    !context?.subject &&
    !context?.hasUnclearSubject &&
    split?.rest.template.startsWith("it ") &&
    /\b(?:this digimon|its)\b/.test(params.clause.template);
  const readContext = isAboutSelf ? { subject: selfTarget } : context;
  const rest = split && readParts({ ...params, clause: split.rest, context: readContext });
  const scaling =
    rest && split.isPronoun && !(context?.subject?.isSelf && !split.isTrailing)
      ? bindCountedSubject({ actions: rest.actions, scaling: split.scaling, context: readContext })
      : split?.scaling;
  const actions = rest && scaling && applyScaling({ ...split, scaling, actions: rest.actions });
  return actions && { ...rest, actions };
}

function readWatchedLimit(params: ReadParams): BodyActions | undefined {
  const limit = params.part === CONTINUOUS_ACTION.value ? splitLimitChange(params.clause) : undefined;
  return limit && !limit.condition ? readLimit({ ...params, limit }) : undefined;
}

type LimitParams = ReadParams & { limit: NonNullable<ReturnType<typeof splitLimitChange>> };

function readLimit({ limit, ...params }: LimitParams): BodyActions | undefined {
  const { base, change } = limit;
  const usual = readParts({ ...params, clause: base });
  const lead = limit.condition && readLead({ ...params, part: CONDITION.value, clause: limit.condition });
  if (!usual || (limit.condition && !lead)) {
    return undefined;
  }
  const condition = lead?.actions[0]?.condition;
  const changed = applyLimitChange({ actions: usual.actions, change: { ...change, ...(condition && { condition }) } });
  if (changed || !lead || usual.actions.length > 1) {
    return changed && { actions: changed, cardIds: [...usual.cardIds, ...(lead?.cardIds ?? [])] };
  }
  const actions = applyLimitChange({ actions: usual.actions, change });
  return actions && joinBranches({ condition: lead, usual, replaced: { actions, cardIds: [] } });
}

type PaidInsteadParams = ReadParams & { paidInstead: NonNullable<ReturnType<typeof splitPaidInstead>> };

function readPaidInstead({ paidInstead, ...params }: PaidInsteadParams): BodyActions | undefined {
  const { before, usual, paid } = paidInstead;
  const first = before ? readParts({ ...params, clause: before }) : { actions: [], cardIds: [] };
  const known = joinParts([usual, paid].map((clause) => readParts({ ...params, clause })));
  const [usualAction, paidAction, ...others] = known?.actions ?? [];
  if (
    !known ||
    !usualAction ||
    !paidAction ||
    !("cost" in paidAction) ||
    paidAction.kind === "CostGatedBlock" ||
    others.length > 0
  ) {
    return undefined;
  }
  const { optional: _, abortOnDecline: __, ...chosen } = paidAction as Action & { abortOnDecline?: boolean };
  return joinParts([
    first,
    { ...known, actions: [{ kind: "Modal", choose: 1, options: [[chosen as Action], [usualAction]] }] },
  ]);
}

type BranchParams = Record<"condition" | "usual" | "replaced", BodyActions>;

function joinBranches({ condition, usual, replaced }: BranchParams): BodyActions {
  const branch = {
    kind: "ConditionalBranch",
    condition: condition.actions[0]?.condition,
    ifTrue: replaced.actions,
    ifFalse: usual.actions,
  } as Action;
  return { actions: [branch], cardIds: [condition, usual, replaced].flatMap(({ cardIds }) => cardIds) };
}

function isFreeOffer(action: Action): boolean {
  return action.optional === true && !action.cost && !action.condition && action.kind !== "Replacement";
}

function joinChoice({ condition, usual, replaced }: BranchParams): BodyActions {
  const isOptional = usual.actions.every(isFreeOffer);
  const [usually, chosen] = [isOptional ? usual.actions : [], replaced.actions].map((offered) =>
    offered.map(({ optional: _, ...action }: Action) => action as Action),
  );
  const modal = {
    kind: "Modal",
    choose: 1,
    ...(isOptional && { optional: true }),
    options: [isOptional ? usually : usual.actions, chosen],
    optionConditions: [null, condition.actions[0]?.condition],
  } as Action;
  return { actions: [modal], cardIds: [condition, usual, replaced].flatMap(({ cardIds }) => cardIds) };
}

type ChoicesParams = ReadParams & { choices: NonNullable<ReturnType<typeof splitChoices>> };

function readChoices({ choices, ...params }: ChoicesParams): BodyActions | undefined {
  const { choose, isOptional, chooseScaling } = choices;
  const all = choices.all && readLead({ ...params, part: CONDITION.value, clause: choices.all });
  const condition = all?.actions[0]?.condition;
  if (choices.all && !condition) {
    return undefined;
  }
  const options = choices.options.map((clause) => readParts({ ...params, clause }));
  const known = joinParts(options);
  const modal = {
    choose,
    options: options.map((option) => option?.actions ?? []),
    ...(condition && { chooseAll: { condition } }),
    ...(chooseScaling && { chooseScaling }),
  };
  return known && { ...known, actions: [{ kind: "Modal", ...modal, ...(isOptional && { optional: true }) }] };
}

type FallbackParams = ReadParams & { fallback: Fallback };

function readFallback({ fallback: stated, ...params }: FallbackParams): BodyActions | undefined {
  const found = readParts({ ...params, clause: stated.first });
  const isDigivolved = found?.actions.at(-1)?.kind === "Digivolve";
  const paid = bindPaidDeletion({ fallback: stated, actions: found?.actions });
  const fallback = paid?.fallback ?? stated;
  const outcome = found && paid ? { ...found, actions: paid.actions } : bindOutcome({ fallback, found });
  const condition = getOutcomeCondition({ condition: fallback.condition, action: outcome?.actions.at(-1) });
  const reveal = splitRevealBlock(fallback.rest);
  const isWholeBlock = reveal !== undefined && !reveal.rest;
  const [dependent, ...later] = (isWholeBlock
    ? undefined
    : splitClauseChain({ ...fallback.rest, isConditional: true })) ?? [fallback.rest];
  if (!outcome || !dependent || (!isWholeBlock && unrelatedSentence.test(hideQuotedText(dependent.template)))) {
    return undefined;
  }
  const isAboutDigivolved = isDigivolved && digivolvedReference.test(dependent.template);
  const acted = outcome.actions.at(-1);
  const isAboutPlayed = acted?.kind === "PlayWithoutCost" && underPlayed.test(dependent.template);
  const evolved = isAboutDigivolved ? bindDigivolved(outcome) : outcome;
  const first = (isAboutPlayed ? bindActedCard({ found: outcome, next: dependent.template }) : undefined) ?? evolved;
  const isAboutResult = isAboutDigivolved || isAboutPlayed || fallback.bindResultAs !== undefined;
  const isAboutUnsuspended = acted?.kind === "Unsuspend" && dependent.template.startsWith("that digimon ");
  const named = isAboutUnsuspended ? [{ ...acted, condition: undefined }] : [];
  const subject = getChosenSubject(isAboutResult ? first.actions : named);
  const context = subject ? { ...params.context, subject } : params.context;
  const isJoined = dependent.template.startsWith("and ");
  const joined = isJoined ? { ...dependent, template: dependent.template.replace(/^and /, "if ") } : dependent;
  const rest = readParts({ ...params, clause: joined, context });
  const others = later.map((clause) => readParts({ ...params, clause }));
  if (rest && condition.kind === "lastTargetDpAtLeast") {
    const weighed = isJoined
      ? undefined
      : weighDeletedTarget({ condition, found: first.actions, actions: rest.actions });
    return weighed && joinParts([{ ...first, actions: weighed }, { ...rest, actions: [] }, ...others]);
  }
  const gated = rest && { condition, actions: rest.actions };
  const actions = gated && ((isJoined ? undefined : applyOnlyCondition(gated)) ?? joinCondition(gated));
  return actions && joinParts([first, { ...rest, actions }, ...others]);
}

function bindDigivolved({ actions, ...others }: BodyActions): BodyActions {
  return {
    ...others,
    actions: [...actions.slice(0, -1), { ...actions.at(-1), bindResultAs: "digivolvedDigimon" } as Action],
  };
}

type OutcomeParams = { fallback: Fallback; found: BodyActions | undefined };

function bindOutcome({ fallback, found }: OutcomeParams): BodyActions | undefined {
  const { condition, kinds, seat, bindResultAs } = fallback;
  if (condition.kind === "bindingContains" && bindResultAs && kinds.includes("Return")) {
    const returned = bindChosenReturn({ action: found?.actions.at(-1), bindResultAs });
    return found && returned && { ...found, actions: [...found.actions.slice(0, -1), returned] };
  }
  const isShuffled = condition.kind === "ifThisEffectDigivolved" && isSecurityShuffle(found?.actions.at(-1));
  const action = found?.actions.at(isShuffled ? -2 : -1);
  if (
    bindResultAs &&
    found?.actions.some((earlier) => "bindResultAs" in earlier && earlier.bindResultAs === bindResultAs)
  ) {
    return found;
  }
  const paidOutcome = isShuffled ? undefined : bindPaidOutcome({ outcome: fallback, action });
  if (found && paidOutcome) {
    return { ...found, actions: [...found.actions.slice(0, -1), paidOutcome] };
  }
  const [only, ...others] = action?.kind === "CostGatedBlock" ? action.actions : [action];
  const isOffered = action !== only && only !== undefined && others.length === 0 && isLeftToOpponent(only);
  const acted = isOffered ? only : action;
  const isStale = acted?.kind === "Draw" && acted.condition && found?.actions.length !== 1;
  const isRival = acted !== undefined && "target" in acted && acted.target?.filter?.controller === "opponent";
  if (!found || !acted || isStale || !kinds.includes(acted.kind) || (seat && isRival !== (seat === "opponent"))) {
    return undefined;
  }
  if (isOffered) {
    return bindResultAs ? undefined : found;
  }
  return bindResultAs
    ? { ...found, actions: [...found.actions.slice(0, -1), { ...action, bindResultAs } as Action] }
    : found;
}

function isSecurityShuffle(action: Action | undefined): boolean {
  return action?.kind === "SecurityManipulation" && action.op === "shuffle";
}

type OutcomeConditionParams = { condition: Condition; actions: Action[] };

function applyOnlyCondition({ condition, actions }: OutcomeConditionParams): Action[] | undefined {
  return actions.some((action) => action.condition) ? undefined : applyCondition({ condition, actions });
}

function joinCondition({ condition, actions }: OutcomeConditionParams): Action[] | undefined {
  const [action, other] = actions;
  return action?.condition && !other && action.kind !== "ConditionalBranch"
    ? [{ ...action, condition: { kind: "allOf", conditions: [condition, action.condition] } } as Action]
    : undefined;
}

type LeadingParams = ReadParams & { leading: LeadingClause };

function readLeading({ leading, ...params }: LeadingParams): BodyActions | undefined {
  const isLasting = params.part === CONTINUOUS_ACTION.value;
  const lead = readLead({ ...params, part: leading.part, clause: leading.lead, isLasting });
  const searched =
    lead?.part === CONDITION.value && !isLasting ? readGatedSearch({ lead, rest: leading.rest }) : undefined;
  if (searched) {
    return searched;
  }
  const reveal = splitRevealBlock(leading.rest);
  const isWholeBlock = reveal !== undefined && !reveal.rest;
  const isWhole =
    isWholeBlock ||
    (lead?.part === CONDITION.value &&
      [followedPlay, searchedDigivolution, sparedDeletion].some((followed) => followed.test(leading.rest.template)));
  const visible = hideQuotedText(leading.rest.template);
  const isMany = !isWhole && laterSentence.test(visible);
  const isUnrelated = !isWhole && unrelatedSentence.test(visible);
  if (
    !lead ||
    (isLasting && lead.part === COST.value) ||
    (isUnrelated && lead.part === CONDITION.value && !splitChoices(leading.rest) && !hasCostLead(leading.rest))
  ) {
    return undefined;
  }
  const isPaid = lead.part === COST.value;
  const rest = readParts({
    ...params,
    part: getRestPart({ part: params.part, lead: lead.part, rest: leading.rest, isMany }),
    clause: isPaid ? restatePaidCount(leading) : leading.rest,
    context: getLeadContext({ lead: leading.lead, actions: lead.actions, context: params.context }),
  });
  const isLostPrevention =
    lead.part === COST.value && isMany && rest?.actions.some((action) => action.kind === "Prevent");
  const nested = rest && !isMany && !isLasting && lead.part === CONDITION.value ? joinGates({ lead, rest }) : undefined;
  if (nested) {
    return nested;
  }
  if (
    !rest ||
    isLostPrevention ||
    (lead.part === CONDITION.value &&
      rest.actions.some(({ condition }, position) => condition && !(position > 0 && ownOutcomes.has(condition.kind))))
  ) {
    return undefined;
  }
  const actions = applyLead({ part: lead.part, lead: lead.actions, actions: rest.actions, isLasting });
  return actions && { actions, cardIds: [...lead.cardIds, ...rest.cardIds] };
}

type GateParams = { lead: Lead; rest: BodyActions };

function joinGates({ lead, rest }: GateParams): BodyActions | undefined {
  const outer = lead.actions[0]?.condition;
  const [action, ...others] = rest.actions;
  const inner = action?.condition;
  if (!outer || !inner || others.length > 0 || "ifFalse" in action) {
    return undefined;
  }
  const condition: Condition = { kind: "allOf", conditions: [outer, inner] };
  return { actions: [{ ...action, condition } as Action], cardIds: [...lead.cardIds, ...rest.cardIds] };
}

function hasCostLead(clause: ClauseTemplate): boolean {
  const leading = splitLeadingClause(clause);
  return (
    clause.template.startsWith("by ") || (leading?.part === CONDITION.value && leading.rest.template.startsWith("by "))
  );
}

function readGatedSearch({ lead, rest }: { lead: BodyActions; rest: ClauseTemplate }): BodyActions | undefined {
  const [search, shuffle, ...followUps] = readSecuritySearch(foldClause(rest)) ?? [];
  const [condition] = lead.actions.map((action) => action.condition);
  return search && shuffle && isSecurityShuffle(shuffle) && followUps.length === 0
    ? { ...lead, actions: [{ ...search, condition } as Action, shuffle] }
    : undefined;
}

function readActed({ leading, ...params }: LeadingParams): BodyActions | undefined {
  const { part, budget: _, ...reading } = params;
  const clause = leading.part === COST.value && part === ACTION.value ? restateActedCost(leading.lead) : undefined;
  const isMany = laterSentence.test(hideQuotedText(leading.rest.template));
  if (!clause || isMany || readLead({ ...reading, part: leading.part, clause: leading.lead })) {
    return undefined;
  }
  const first = readParts({ ...params, clause });
  const [action, ...others] = first?.actions ?? [];
  const isUnclear = !action || others.length > 0 || action.condition || action.cost || !("target" in action);
  const rest = first && !isUnclear ? readParts({ ...params, clause: leading.rest }) : undefined;
  if (!first || !rest || rest.actions.some(({ condition }) => condition)) {
    return undefined;
  }
  const condition: Condition = { kind: action?.kind === "Digivolve" ? "ifThisEffectDigivolved" : "ifThisEffectActed" };
  const acted = { ...action, effectTextPart: costMarks.acted, optional: true, abortOnDecline: true } as Action;
  return joinParts([
    { ...first, actions: [acted] },
    { ...rest, actions: applyCondition({ condition, actions: rest.actions }) },
  ]);
}

function readWhile({ leading, ...params }: LeadingParams): BodyActions | undefined {
  const held = findPart({ ...params, part: leading.part, clause: leading.lead });
  const condition = held?.actions[0]?.condition;
  const context = held && getLeadContext({ lead: leading.lead, actions: held.actions, context: params.context });
  const rest = condition && readParts({ ...params, clause: leading.rest, context });
  const actions = condition && rest?.actions.map((action) => gateLastingAction({ action, condition }));
  const known = actions?.filter((action) => action !== undefined);
  return rest && known?.length === rest.actions.length
    ? { actions: known.flat(), cardIds: [...held.cardIds, ...rest.cardIds] }
    : undefined;
}

type Lead = BodyActions & { part: SentencePart };

function readLead({ isLasting, ...params }: Params & { isLasting?: boolean }): Lead | undefined {
  const { part, clause } = params;
  if (part === COST.value) {
    const cost = findPart(params);
    return cost && { ...cost, part };
  }
  const { template, values } = clause;
  const asCondition = {
    ...params,
    part: CONDITION.value,
    clause: { template: template.replace(/^when/, "if"), values },
  };
  const asTrigger = { ...params, part: TRIGGER.value, clause: { template: template.replace(/^if/, "when"), values } };
  const readings = part === TRIGGER.value ? [asTrigger, asCondition] : [asCondition, asTrigger];
  for (const reading of readings) {
    const isEvent = reading.part === TRIGGER.value;
    const isStated = reading.part === part;
    if (isEvent ? !isLasting && !isStated : isLasting && !isStated) {
      continue;
    }
    const watch = () => (isEvent && isLasting ? readWatcher(reading) : undefined);
    const stated = looselyScriptedLead.test(reading.clause.template) ? watch() : undefined;
    const found = stated ?? findPart(reading) ?? watch();
    if (found) {
      return { ...found, part: reading.part };
    }
  }
  return undefined;
}

function readWatcher({ clause, context }: Pick<Params, "clause" | "context">): BodyActions | undefined {
  const watcher = readPrintedWatcher(clause);
  const actions = watcher ? [watcher] : readPrintedPart({ part: TRIGGER.value, clause, context });
  return actions && { actions, cardIds: [] };
}

function readJoined(params: ReadParams): BodyActions | undefined {
  const { part, clause } = params;
  if (sharedLead.test(clause.template) || hasSharedCondition(clause.template)) {
    return undefined;
  }
  for (const joined of splitJoinedActions(clause).map(shareSubject)) {
    const actions = part === ACTION.value ? shareDuration(joined) : joined;
    const found = readPair({ ...params, pair: actions });
    if (found) {
      return found;
    }
  }
  for (const changes of splitJoinedChanges(clause)) {
    const isStated = part !== ACTION.value || statedDuration.test(changes[0].template);
    const timed = isStated ? changes : shareLastDuration(changes);
    const found =
      readChain({ ...params, chain: timed, isOneSentence: true }) ??
      (timed === changes ? undefined : readChain({ ...params, chain: changes, isOneSentence: true }));
    if (found) {
      return found;
    }
  }
  return undefined;
}

type PairParams = ReadParams & { pair: readonly ClauseTemplate[] };

function readPair({ pair: [first, last], context, ...params }: PairParams): BodyActions | undefined {
  const led = first && readParts({ ...params, context, clause: first });
  const chosen = led?.actions.some((action) => action.optional) ? undefined : led && getChosenSubject(led.actions);
  const shared = context?.subject || !chosen ? context : { ...context, subject: chosen };
  const joined = led && last && joinParts([led, readParts({ ...params, context: shared, clause: last })]);
  return joined && { ...joined, actions: shareChoice(joined.actions) };
}

type ChainParams = ReadParams & { chain: readonly ClauseTemplate[]; isOneSentence?: boolean };

function readChain({ chain, isOneSentence, ...params }: ChainParams): BodyActions | undefined {
  if (chain.slice(0, -1).some(hasCostLead)) {
    return undefined;
  }
  const known: (BodyActions | undefined)[] = [];
  let { context } = params;
  for (const [position, printed] of chain.entries()) {
    const clause = inheritDuration({ clause: printed, previous: chain[position - 1] });
    const read = readParts({ ...params, clause, context });
    const next = chain[position + 1]?.template ?? "";
    const found = [playedReference, playedHost, hostReference, scaledReference].some((reference) =>
      reference.test(next),
    )
      ? bindActedCard({ found: read, next })
      : read;
    known.push(found);
    if (found && context === params.context && found.actions.every(({ kind }) => subjectlessKinds.has(kind))) {
      continue;
    }
    const placed = borrowedFromPlaced.test(next) ? found?.actions.at(-1) : undefined;
    const isPlacedOnSelf = placed?.kind === "PlaceUnder" && placed.underFilter?.isSelfRef === true;
    const subject = isPlacedOnSelf
      ? selfTarget
      : found && (getChosenSubject(found.actions) ?? (isOneSentence ? undefined : getHeldSelf(found.actions)));
    const hasUnclearSubject = !subject && found?.actions.some((action) => "target" in action);
    context = { ...params.context, subject, hasUnclearSubject };
  }
  const joined = joinParts(known);
  return joined && { ...joined, actions: gatePaidChain(joined.actions) };
}

type BindParams = { found: BodyActions | undefined; next: string };

function bindActedCard({ found, next }: BindParams): BodyActions | undefined {
  const action = found?.actions.at(-1);
  const isNamed = next.startsWith("it ");
  if (found && action?.kind === "PlayWithoutCost" && (action.target?.count === 1 || isNamed)) {
    return { ...found, actions: [...found.actions.slice(0, -1), { ...action, bindResultAs: "playedDigimon" }] };
  }
  if (found && action?.kind === "Suspend" && action.scaling && scaledReference.test(next)) {
    return { ...found, actions: [...found.actions.slice(0, -1), { ...action, bindResultAs: "suspendedDigimon" }] };
  }
  if (
    found &&
    action?.kind === "PlaceUnder" &&
    action.underFilter &&
    !action.underFilter.isSelfRef &&
    !action.bindHostAs
  ) {
    return { ...found, actions: [...found.actions.slice(0, -1), { ...action, bindHostAs: "placedHost" }] };
  }
  return found && isNamed && (action?.kind === "Digivolve" || action?.kind === "DnaDigivolve")
    ? bindDigivolved(found)
    : found;
}

function shareDuration(joined: readonly [ClauseTemplate, ClauseTemplate]): readonly ClauseTemplate[] {
  return isTimeless(joined[0].template) ? shareLastDuration(joined) : joined;
}

function shareLastDuration([first, last]: readonly [ClauseTemplate, ClauseTemplate]): readonly ClauseTemplate[] {
  const duration = trailingDuration.exec(normalizeSentencePart(last.template))?.[0];
  return duration ? [{ ...first, template: `${first.template} ${duration}` }, last] : [first, last];
}

function isTimeless(template: string): boolean {
  return lastingChange.test(template) && !statedDuration.test(template);
}

type RestParams = { part: SentencePart; lead: SentencePart; rest: ClauseTemplate; isMany: boolean };

function getRestPart({ part, lead, rest, isMany }: RestParams): SentencePart {
  if (lead === COST.value && !isMany && isChoice(rest) && !splitDelayedEnd(rest)) {
    return PAID_CHOICE.value;
  }
  return lead === TRIGGER.value ? ACTION.value : part;
}

function findPart({
  sentenceParts,
  part,
  clause,
  isWholeSentence = false,
  isRestated = false,
  isOption,
  context,
}: Params): BodyActions | undefined {
  if (unclearKinds.test(clause.template) || (part === ACTION.value && isTimeless(clause.template))) {
    return undefined;
  }
  const wordings = readPartWordings({ part, clause });
  for (const { template, values, phrases } of wordings) {
    const isOpenEnded = part === ACTION.value ? lastingChange.test(template) : !isRestated;
    if (isWholeSentence && isOpenEnded && phrases.length === 0) {
      continue;
    }
    const learned = sentenceParts.get(getSentencePartKey({ part, template }));
    const found = learned && findBodyActions({ template: learned, values });
    if (found !== undefined) {
      return { ...found, actions: unfoldPredicates({ value: found.actions, phrases }) as Action[] };
    }
  }
  const [wording] = wordings;
  if (!wording) {
    return undefined;
  }
  if (part === CONTINUOUS_ACTION.value) {
    const actions = readContinuousActions(wording);
    if (actions) {
      return { actions, cardIds: [] };
    }
  }
  const action =
    (part === ACTION.value ? readDnaAction({ clause, isOption }) : undefined) ??
    readPrintedAction({ part, ...wording });
  const read = action ? [action] : part === TRIGGER.value ? undefined : readPrintedPart({ part, clause, context });
  const actions = read && bindCountedPronoun({ actions: read, template: clause.template, context });
  return actions && { actions, cardIds: [] };
}

function unfoldPredicates({ value, phrases }: { value: unknown; phrases: readonly string[] }): unknown {
  if (Array.isArray(value)) {
    return value.map((child) => unfoldPredicates({ value: child, phrases }));
  }
  if (typeof value !== "object" || value === null) {
    return value;
  }
  const { cards, ...others } = value as Record<string, unknown>;
  const isFolded = typeof cards === "string";
  return {
    ...Object.fromEntries(
      Object.entries(isFolded ? others : value).map(([key, child]) => [
        key,
        unfoldPredicates({ value: child, phrases }),
      ]),
    ),
    ...(isFolded && (JSON.parse(phrases[Number(cards.slice("cards ".length))] ?? "{}") as object)),
  };
}

function joinParts(parts: readonly (BodyActions | undefined)[]): BodyActions | undefined {
  const known = parts.filter((part) => part !== undefined);
  return known.length < parts.length
    ? undefined
    : { actions: known.flatMap(({ actions }) => actions), cardIds: known.flatMap(({ cardIds }) => cardIds) };
}

function followWatcher(watcher: Action): (action: Action) => Action {
  return (action) =>
    watcher.kind === "Replacement" && action.kind === "Replacement" && action.mode === "reduceCost"
      ? { ...action, event: watcher.event }
      : action;
}

type ConditionParams = { condition: Condition | undefined; actions: Action[]; isLasting?: boolean };

function applyCondition({ condition, actions, isLasting }: ConditionParams): Action[] {
  const [first] = actions;
  const isBranched = first !== undefined && branchedKinds.has(first.kind);
  return (actions.length === 1 && !isBranched) || isLasting
    ? actions.map((action) => ({ ...action, condition }) as Action)
    : [{ kind: "ConditionalBranch", condition, ifTrue: actions } as Action];
}

function isLeftToOpponent(action: Action): boolean {
  const chosenBy = [
    "chooser" in action && action.chooser,
    "optionalFor" in action && action.optionalFor,
    "target" in action && typeof action.target === "object" && "chooser" in action.target && action.target.chooser,
  ];
  return chosenBy.includes("opponent");
}

type LeadParams = { part: SentencePart; lead: readonly Action[]; actions: Action[]; isLasting: boolean };

function applyLead({ part, lead, actions, isLasting }: LeadParams): Action[] | undefined {
  if (part === TRIGGER.value) {
    const watchers = lead.map((watcher) =>
      settleReductions({ ...watcher, actions: actions.map(followWatcher(watcher)) } as Action),
    );
    return watchers.every((watcher) => watcher !== undefined)
      ? watchers.map(keepPreventedCard).map(gatherLeavingCards)
      : undefined;
  }
  const [holder] = lead;
  if (part === CONDITION.value) {
    return applyCondition({ condition: holder?.condition, actions, isLasting });
  }
  if (lead.length > 1) {
    const choice = joinCostChoice({ lead, actions });
    return choice && [choice];
  }
  const isAttackPaid = typeof holder?.cost === "object" && holder.cost.kind === "attack";
  const granted = isAttackPaid ? joinGrantedKeywords(actions) : undefined;
  if (isAttackPaid && !granted) {
    return undefined;
  }
  const [paid] = granted ? [granted] : actions;
  if (actions.length === 1 && paid?.kind === "DigiXrosMaterialZoneExpansion") {
    const { kind, zones, duration } = paid;
    return [{ kind, zones, duration, cost: holder?.cost } as Action];
  }
  const isSingle =
    (granted ?? actions.length === 1) &&
    paid &&
    !paid.cost &&
    !paid.condition &&
    !blockPaidKinds.has(paid.kind) &&
    !paidCardLook.test(JSON.stringify(paid)) &&
    !isLeftToOpponent(paid);
  if (!isSingle && actions.some((action) => !action.cost && JSON.stringify(action).includes('"usePaidCount"'))) {
    return undefined;
  }
  return [
    {
      ...(isSingle ? paid : { kind: "CostGatedBlock" }),
      cost: holder?.cost,
      ...(!isSingle && { actions }),
      optional: true,
      abortOnDecline: true,
    } as Action,
  ];
}
