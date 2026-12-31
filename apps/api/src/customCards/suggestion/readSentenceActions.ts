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
import { bindComparedCards } from "#api/customCards/suggestion/printed/bindComparedCards";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import { getChosenSubject } from "#api/customCards/suggestion/printed/getChosenSubject";
import { costMarks } from "#api/customCards/suggestion/printed/costMarks";
import { joinCostChoice } from "#api/customCards/suggestion/printed/joinCostChoice";
import { inheritDuration } from "#api/customCards/suggestion/printed/inheritDuration";
import { keepPreventedCard } from "#api/customCards/suggestion/printed/keepPreventedCard";
import { grantEffect } from "#api/customCards/suggestion/printed/grantEffect";
import { getLeadContext } from "#api/customCards/suggestion/printed/getLeadContext";
import type { ReadingContext } from "#api/customCards/suggestion/printed/ReadingContext";
import { readPrintedPart } from "#api/customCards/suggestion/printed/readPrintedPart";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { repeatAction } from "#api/customCards/suggestion/printed/repeatAction";
import { restateActedCost } from "#api/customCards/suggestion/printed/restateActedCost";
import { restatePaidCount } from "#api/customCards/suggestion/printed/restatePaidCount";
import { restateChosenTarget } from "#api/customCards/suggestion/printed/restateChosenTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";
import { splitScaledClause } from "#api/customCards/suggestion/printed/splitScaledClause";
import { splitActedLead } from "#api/customCards/suggestion/printed/splitActedLead";
import { gateLastingAction } from "#api/customCards/suggestion/printed/gateLastingAction";
import { splitBattleEnd } from "#api/customCards/suggestion/printed/splitBattleEnd";
import { splitChoices } from "#api/customCards/suggestion/printed/splitChoices";
import { type Fallback, splitFallback } from "#api/customCards/suggestion/printed/splitFallback";
import { splitGrantedChange } from "#api/customCards/suggestion/printed/splitGrantedChange";
import { splitGrantedEffect } from "#api/customCards/suggestion/printed/splitGrantedEffect";
import { splitInstead } from "#api/customCards/suggestion/printed/splitInstead";
import { splitOtherwise } from "#api/customCards/suggestion/printed/splitOtherwise";
import { splitJoinedChanges } from "#api/customCards/suggestion/printed/splitJoinedChanges";
import { splitLimitChange } from "#api/customCards/suggestion/printed/splitLimitChange";
import { splitRepeat } from "#api/customCards/suggestion/printed/splitRepeat";
import { splitSentences } from "#api/customCards/suggestion/printed/splitSentences";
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
const lastingChange = /\b(?:gets?|gains?) ?[<+-]|\bcan't\b/;
const statedDuration = /\b(?:for (?:the turn|this attack)|until|during|while|next unsuspend phase|and attacks?$)\b/;
const laterSentence = /[.>](?:then\b|[^<.]*\bthen,)|_ ?then\b|\.(?=.)/;
const unrelatedSentence = /[.>](?:then\b|[^<.]*\bthen,)|_ ?then\b|\.(?=.)(?!(?:it|that digimon) )/;
const playedReference =
  /^(?:if [^,]+,)?(?:it|that digimon) |^at the next end of your opponent's turn,(?:return|delete) (?:it|that digimon)\b/;
const followedPlay =
  /^(?:you may )?play [^.]+(?:\.(?:then, ?)?(?:it |that digimon |at [^.,]+,(?:delete the just played|return it) )[^.]+)+\.?$/;
const blockPaidKinds: ReadonlySet<Action["kind"]> = new Set([
  "DisableSecurityEffect",
  "ModifySecurityDP",
  "Recover",
  "StackTrashLock",
]);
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
  const actions = compared && bindCountedMoves(compared.actions);
  return actions && { ...found, actions };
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
  const reveal = isAction ? splitRevealBlock(clause) : undefined;
  const revealed = reveal?.rest && readChain({ ...params, chain: [reveal.block, reveal.rest] });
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
  if (boundToWholeSentence.test(visible)) {
    return undefined;
  }
  const isQuoted = visible !== template && !laterSentence.test(visible);
  const chain =
    isQuoted || template.startsWith("by ")
      ? undefined
      : (splitPaidTail(clause) ??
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
    const later = readParts({ ...params, clause: ended });
    return later && { ...later, actions: [watchBattleEnd(later.actions)] };
  }
  const fallback = splitFallback(clause);
  if (fallback) {
    return readFallback({ ...params, fallback });
  }
  const limit = splitLimitChange(clause);
  if (limit) {
    return readLimit({ ...params, limit });
  }
  const instead = splitInstead(clause);
  if (instead) {
    const condition = readLead({ ...params, part: CONDITION.value, clause: instead.condition });
    const [usual, replaced] = [instead.usual, instead.replaced].map((part) => readParts({ ...params, clause: part }));
    return condition && usual && replaced && joinBranches({ condition, usual, replaced });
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

function readGranted(params: ReadParams): BodyActions | undefined {
  const { part, clause, context } = params;
  const changes = splitGrantedChange(clause);
  if (changes) {
    return readChain({ ...params, chain: changes });
  }
  const granted = splitGrantedEffect(clause);
  const target = granted && readPrintedTarget({ clause: granted.target, subject: context?.subject });
  if (!target || (part === ACTION.value) !== (granted.duration !== undefined)) {
    return undefined;
  }
  const { trigger, body, libraryName, duration } = granted;
  const cardPlace = trigger === "onDeletionOf" ? CardPlace.TRASH.value : undefined;
  const gained = trigger
    ? readParts({ ...params, part: ACTION.value, clause: body, context: { subject: selfTarget, cardPlace } })
    : undefined;
  const action = grantEffect({ target, trigger, actions: gained?.actions, libraryName, duration });
  return action && { actions: [action], cardIds: gained?.cardIds ?? [] };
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
    rest && split.isPronoun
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

type ChoicesParams = ReadParams & { choices: NonNullable<ReturnType<typeof splitChoices>> };

function readChoices({ choices, ...params }: ChoicesParams): BodyActions | undefined {
  const { choose, isOptional } = choices;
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
  };
  return known && { ...known, actions: [{ kind: "Modal", ...modal, ...(isOptional && { optional: true }) }] };
}

type FallbackParams = ReadParams & { fallback: Fallback };

function readFallback({ fallback, ...params }: FallbackParams): BodyActions | undefined {
  const { condition } = fallback;
  const first = bindOutcome({ fallback, found: readParts({ ...params, clause: fallback.first }) });
  const [dependent, ...later] = splitClauseChain({ ...fallback.rest, isConditional: true }) ?? [fallback.rest];
  if (!first || !dependent || unrelatedSentence.test(hideQuotedText(dependent.template))) {
    return undefined;
  }
  const rest = readParts({ ...params, clause: dependent });
  const others = later.map((clause) => readParts({ ...params, clause }));
  return rest && !rest.actions.some((action) => action.condition)
    ? joinParts([first, { ...rest, actions: applyCondition({ condition, actions: rest.actions }) }, ...others])
    : undefined;
}

type OutcomeParams = { fallback: Fallback; found: BodyActions | undefined };

function bindOutcome({ fallback, found }: OutcomeParams): BodyActions | undefined {
  const { kinds, seat, bindResultAs } = fallback;
  const action = found?.actions.at(-1);
  const isRival = action !== undefined && "target" in action && action.target?.filter?.controller === "opponent";
  if (!found || !action || !kinds.includes(action.kind) || (seat && isRival !== (seat === "opponent"))) {
    return undefined;
  }
  return bindResultAs
    ? { ...found, actions: [...found.actions.slice(0, -1), { ...action, bindResultAs } as Action] }
    : found;
}

type LeadingParams = ReadParams & { leading: LeadingClause };

function readLeading({ leading, ...params }: LeadingParams): BodyActions | undefined {
  const isLasting = params.part === CONTINUOUS_ACTION.value;
  const lead = readLead({ ...params, part: leading.part, clause: leading.lead, isLasting });
  const reveal = splitRevealBlock(leading.rest);
  const isWholeBlock = reveal !== undefined && !reveal.rest;
  const isWhole = isWholeBlock || (lead?.part === CONDITION.value && followedPlay.test(leading.rest.template));
  const visible = hideQuotedText(leading.rest.template);
  const isMany = !isWhole && laterSentence.test(visible);
  const isUnrelated = !isWhole && unrelatedSentence.test(visible);
  if (
    !lead ||
    (isLasting && lead.part === COST.value) ||
    (isUnrelated && lead.part === CONDITION.value && !splitChoices(leading.rest))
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
  if (
    !rest ||
    isLostPrevention ||
    (lead.part === CONDITION.value &&
      rest.actions.some(
        ({ condition }, position) => condition && !(position > 0 && condition.kind === "ifThisEffectActed"),
      ))
  ) {
    return undefined;
  }
  const actions = applyLead({ part: lead.part, lead: lead.actions, actions: rest.actions, isLasting });
  return actions && { actions, cardIds: [...lead.cardIds, ...rest.cardIds] };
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
  if (sharedLead.test(clause.template)) {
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
      readChain({ ...params, chain: timed }) ??
      (timed === changes ? undefined : readChain({ ...params, chain: changes }));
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
  return led && last && joinParts([led, readParts({ ...params, context: shared, clause: last })]);
}

type ChainParams = ReadParams & { chain: readonly ClauseTemplate[] };

function readChain({ chain, ...params }: ChainParams): BodyActions | undefined {
  if (chain.slice(0, -1).some(({ template }) => template.startsWith("by "))) {
    return undefined;
  }
  const known: (BodyActions | undefined)[] = [];
  let { context } = params;
  for (const [position, printed] of chain.entries()) {
    const clause = inheritDuration({ clause: printed, previous: chain[position - 1] });
    const read = readParts({ ...params, clause, context });
    const next = chain[position + 1]?.template ?? "";
    const found = playedReference.test(next) ? bindActedCard({ found: read, next }) : read;
    known.push(found);
    const subject = found && getChosenSubject(found.actions);
    const hasUnclearSubject = !subject && found?.actions.some((action) => "target" in action);
    context = { ...params.context, subject, hasUnclearSubject };
  }
  return joinParts(known);
}

type BindParams = { found: BodyActions | undefined; next: string };

function bindActedCard({ found, next }: BindParams): BodyActions | undefined {
  const action = found?.actions.at(-1);
  const isNamed = next.startsWith("it ");
  if (found && action?.kind === "PlayWithoutCost" && (action.target?.count === 1 || isNamed)) {
    return { ...found, actions: [...found.actions.slice(0, -1), { ...action, bindResultAs: "playedDigimon" }] };
  }
  return found && isNamed && (action?.kind === "Digivolve" || action?.kind === "DnaDigivolve")
    ? { ...found, actions: [...found.actions.slice(0, -1), { ...action, bindResultAs: "digivolvedDigimon" }] }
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
  if (lead === COST.value && !isMany && isChoice(rest)) {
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
  return actions.length === 1 || isLasting
    ? actions.map((action) => ({ ...action, condition }) as Action)
    : [{ kind: "ConditionalBranch", condition, ifTrue: actions } as Action];
}

type LeadParams = { part: SentencePart; lead: readonly Action[]; actions: Action[]; isLasting: boolean };

function applyLead({ part, lead, actions, isLasting }: LeadParams): Action[] | undefined {
  if (part === TRIGGER.value) {
    return lead.map((watcher) =>
      keepPreventedCard({ ...watcher, actions: actions.map(followWatcher(watcher)) } as Action),
    );
  }
  const [holder] = lead;
  if (part === CONDITION.value) {
    return applyCondition({ condition: holder?.condition, actions, isLasting });
  }
  if (lead.length > 1) {
    const choice = joinCostChoice({ lead, actions });
    return choice && [choice];
  }
  const [paid] = actions;
  const isSingle = actions.length === 1 && paid && !paid.cost && !paid.condition && !blockPaidKinds.has(paid.kind);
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
