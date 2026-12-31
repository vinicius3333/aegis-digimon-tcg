import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { type BodyActions, findBodyActions } from "#api/customCards/suggestion/findBodyActions";
import { getSentencePartKey } from "#api/customCards/suggestion/getSentencePartKey";
import { isChoice } from "#api/customCards/suggestion/isChoice";
import { normalizeSentencePart } from "#api/customCards/suggestion/normalizeSentencePart";
import { getChosenSubject } from "#api/customCards/suggestion/printed/getChosenSubject";
import { getLeadContext } from "#api/customCards/suggestion/printed/getLeadContext";
import type { ReadingContext } from "#api/customCards/suggestion/printed/ReadingContext";
import { readPrintedPart } from "#api/customCards/suggestion/printed/readPrintedPart";
import { splitChoices } from "#api/customCards/suggestion/printed/splitChoices";
import { splitFallback } from "#api/customCards/suggestion/printed/splitFallback";
import { splitSentences } from "#api/customCards/suggestion/printed/splitSentences";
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
import { splitClauseChain } from "#api/customCards/suggestion/splitClauseChain";
import { splitJoinedActions } from "#api/customCards/suggestion/splitJoinedActions";
import { type LeadingClause, splitLeadingClause } from "#api/customCards/suggestion/splitLeadingClause";
import { splitLeadingDuration } from "#api/customCards/suggestion/splitLeadingDuration";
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

const boundToWholeSentence = /\bif you d(?:o|id)\b|\bthis effect\b|\binstead\b/;
const unclearKinds = /\ba digimon and tamer\b/;
const lastingChange = /\b(?:gets?|gains?) ?[<+-]|\bcan't\b/;
const statedDuration = /\b(?:for the turn|until|during|while)\b/;
const laterSentence = /[.>](?:then\b|[^<.]*\bthen,)|\.(?=.)/;
const failableKinds: Readonly<Partial<Record<Condition["kind"], readonly Action["kind"][]>>> = {
  ifThisEffectDidNotDelete: ["Delete"],
  ifThisEffectDidNotSuspend: ["Suspend"],
  ifThisEffectActed: ["Delete", "PlaceUnder", "PlayWithoutCost", "Return"],
};
const sharedLead = /^(?:while|for (?:each|every)) /;
const trailingDuration = new RegExp(`(?:${Object.keys(printedDurations).join("|")})$`);
const { ACTION, CONTINUOUS_ACTION, PAID_CHOICE, TRIGGER, CONDITION, COST } = SentencePart;

export function readSentenceActions(params: Params): BodyActions | undefined {
  const budget = { remaining: suggestionLimits.partAttemptsMax };
  return readParts({ ...params, budget });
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
  if (isAction && template.startsWith("activate the effect below")) {
    return readRepeatedAction({ clause, read: readBase });
  }
  const searched = isAction && isWholeSentence ? readSecurityChoice(clause) : undefined;
  if (searched) {
    return { actions: searched, cardIds: [] };
  }
  if (isAction && template.endsWith("this effect's level maximum")) {
    return readLevelAdjustment({ clause, read: readBase });
  }
  const choices = isAction ? splitChoices(clause) : undefined;
  if (choices) {
    return readChoices({ ...params, choices });
  }
  const fallback = isAction ? splitFallback(clause) : undefined;
  if (fallback) {
    return readFallback({ ...params, fallback });
  }
  if (boundToWholeSentence.test(template)) {
    return undefined;
  }
  const chain = splitClauseChain(clause) ?? (isAction ? splitSentences(clause) : undefined);
  if (chain) {
    return readChain({ ...params, chain });
  }
  const timed = splitLeadingDuration(clause);
  if (timed) {
    const { duration, rest } = timed;
    return readParts({ ...params, clause: { ...rest, template: `${rest.template} ${duration}` } });
  }
  const leading = splitLeadingClause(clause);
  return leading ? readLeading({ ...params, leading }) : readJoined(params);
}

type ChoicesParams = ReadParams & { choices: NonNullable<ReturnType<typeof splitChoices>> };

function readChoices({ choices, ...params }: ChoicesParams): BodyActions | undefined {
  const { choose, isOptional } = choices;
  const options = choices.options.map((clause) => readParts({ ...params, clause }));
  const known = joinParts(options);
  const modal = { choose, options: options.map((option) => option?.actions ?? []) };
  return known && { ...known, actions: [{ kind: "Modal", ...modal, ...(isOptional && { optional: true }) }] };
}

type FallbackParams = ReadParams & { fallback: NonNullable<ReturnType<typeof splitFallback>> };

function readFallback({ fallback, ...params }: FallbackParams): BodyActions | undefined {
  const { condition } = fallback;
  const first = readParts({ ...params, clause: fallback.first });
  const lastKind = first?.actions.at(-1)?.kind;
  if (!lastKind || !failableKinds[condition.kind]?.includes(lastKind) || laterSentence.test(fallback.rest.template)) {
    return undefined;
  }
  const rest = readParts({ ...params, clause: fallback.rest });
  return rest && !rest.actions.some((action) => action.condition)
    ? joinParts([first, { ...rest, actions: applyCondition({ condition, actions: rest.actions }) }])
    : undefined;
}

type LeadingParams = ReadParams & { leading: LeadingClause };

function readLeading({ leading, ...params }: LeadingParams): BodyActions | undefined {
  const { part, context } = params;
  const isLasting = part === CONTINUOUS_ACTION.value;
  const watchesEvent = isLasting && leading.part === TRIGGER.value;
  const canContinue =
    splitChoices(leading.rest) ?? (watchesEvent && (splitClauseChain(leading.rest) ?? splitSentences(leading.rest)));
  const paysWithoutTiming = isLasting && leading.part === COST.value;
  if (paysWithoutTiming || (laterSentence.test(leading.rest.template) && !canContinue)) {
    return undefined;
  }
  const lead =
    findPart({ ...params, part: leading.part, clause: leading.lead }) ??
    (watchesEvent ? readWatcher({ clause: leading.lead, context }) : undefined);
  const rest =
    lead &&
    readParts({
      ...params,
      part: getRestPart({ part, leading }),
      clause: leading.rest,
      context: getLeadContext({ lead: leading.lead, actions: lead.actions, context }),
    });
  if (!rest || (leading.part === CONDITION.value && rest.actions.some((action) => action.condition))) {
    return undefined;
  }
  return {
    actions: applyLead({ part: leading.part, lead: lead.actions, actions: rest.actions, isLasting }),
    cardIds: [...lead.cardIds, ...rest.cardIds],
  };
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
  for (const joined of splitJoinedActions(clause)) {
    const actions = part === ACTION.value ? shareDuration(joined) : joined;
    const found = joinParts(actions.map((action) => readParts({ ...params, clause: action })));
    if (found) {
      return found;
    }
  }
  return undefined;
}

type ChainParams = ReadParams & { chain: readonly ClauseTemplate[] };

function readChain({ chain, ...params }: ChainParams): BodyActions | undefined {
  if (chain.some(({ template }) => template.startsWith("by "))) {
    return undefined;
  }
  const known: (BodyActions | undefined)[] = [];
  let { context } = params;
  for (const [position, clause] of chain.entries()) {
    const read = readParts({ ...params, clause, context });
    const found = /^(?:it|that digimon) /.test(chain[position + 1]?.template ?? "") ? bindPlayedCard(read) : read;
    known.push(found);
    context = { ...params.context, subject: found && getChosenSubject(found.actions) };
  }
  return joinParts(known);
}

function bindPlayedCard(found: BodyActions | undefined): BodyActions | undefined {
  const action = found?.actions.at(-1);
  return found && action?.kind === "PlayWithoutCost" && action.target?.count === 1
    ? { ...found, actions: [...found.actions.slice(0, -1), { ...action, bindResultAs: "playedDigimon" }] }
    : found;
}

function shareDuration([first, last]: readonly [ClauseTemplate, ClauseTemplate]): readonly ClauseTemplate[] {
  const duration = trailingDuration.exec(normalizeSentencePart(last.template))?.[0];
  return duration && isTimeless(first.template)
    ? [{ ...first, template: `${first.template} ${duration}` }, last]
    : [first, last];
}

function isTimeless(template: string): boolean {
  return lastingChange.test(template) && !statedDuration.test(template);
}

type RestParams = { part: SentencePart; leading: LeadingClause };

function getRestPart({ part, leading }: RestParams): SentencePart {
  if (leading.part === COST.value && isChoice(leading.rest)) {
    return PAID_CHOICE.value;
  }
  return leading.part === TRIGGER.value ? ACTION.value : part;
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
  if (isWholeSentence && part === CONTINUOUS_ACTION.value) {
    const actions = readContinuousActions(wording);
    if (actions) {
      return { actions, cardIds: [] };
    }
  }
  const action =
    (part === ACTION.value ? readDnaAction({ clause, isOption }) : undefined) ??
    readPrintedAction({ part, ...wording });
  const actions = action ? [action] : part === TRIGGER.value ? undefined : readPrintedPart({ part, clause, context });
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

function applyLead({ part, lead, actions, isLasting }: LeadParams): Action[] {
  if (part === TRIGGER.value) {
    return lead.map((watcher) => ({ ...watcher, actions: actions.map(followWatcher(watcher)) }) as Action);
  }
  const [holder] = lead;
  if (part === CONDITION.value) {
    return applyCondition({ condition: holder?.condition, actions, isLasting });
  }
  const paid = actions.length === 1 ? actions[0] : { kind: "CostGatedBlock", actions };
  return [{ ...paid, cost: holder?.cost, optional: true, abortOnDecline: true } as Action];
}
