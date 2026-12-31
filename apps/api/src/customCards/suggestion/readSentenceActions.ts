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
import { readPrintedEvolution } from "#api/customCards/suggestion/readPrintedEvolution";
import { readPrintedWatcher } from "#api/customCards/suggestion/readPrintedWatcher";
import { readRepeatedAction } from "#api/customCards/suggestion/readRepeatedAction";
import { readSecurityChoice } from "#api/customCards/suggestion/readSecurityChoice";
import { readTimedKeywords } from "#api/customCards/suggestion/readTimedKeywords";
import { SentencePart } from "#api/customCards/suggestion/SentencePart";
import { splitClauseChain } from "#api/customCards/suggestion/splitClauseChain";
import { splitJoinedActions } from "#api/customCards/suggestion/splitJoinedActions";
import { type LeadingClause, splitLeadingClause } from "#api/customCards/suggestion/splitLeadingClause";
import { splitLeadingDuration } from "#api/customCards/suggestion/splitLeadingDuration";
import { splitSharedDuration } from "#api/customCards/suggestion/splitSharedDuration";
import { suggestionLimits } from "#api/customCards/suggestion/suggestionLimits";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";

type PartParams = {
  sentenceParts: Pick<SuggestionIndex["sentenceParts"], "get">;
  part: SentencePart;
  clause: ClauseTemplate;
  context?: ReadingContext;
};
type Params = PartParams & {
  isWholeSentence?: boolean;
  isRestated?: boolean;
  isOption?: boolean;
  isAllTurns?: boolean;
};

const boundToWholeSentence = /\bif you d(?:o|id)\b|\bthis effect\b|\binstead\b/;
const lastingChange = /\b(?:gets?|gains?) ?[<+-]|\bcan't\b/;
const statedDuration = /\b(?:for the turn|until|during|while)\b/;
const laterSentence = /[.>](?:then\b|[^<.]*\bthen,)|\.(?=.)/;
const failableKinds: Readonly<Partial<Record<Condition["kind"], readonly Action["kind"][]>>> = {
  ifThisEffectDidNotDelete: ["Delete"],
  ifThisEffectDidNotSuspend: ["Suspend"],
  ifThisEffectActed: ["Delete", "PlaceUnder", "PlayWithoutCost", "Return"],
};
const trailingDuration = new RegExp(`(?:${Object.keys(printedDurations).join("|")})$`);
const { ACTION, PAID_CHOICE, TRIGGER, CONDITION, COST } = SentencePart;

export function readSentenceActions(params: Params): BodyActions | undefined {
  const budget = { remaining: suggestionLimits.partAttemptsMax };
  return readParts({ ...params, budget });
}

type ReadParams = Params & { budget: { remaining: number } };

function readParts({ budget, ...params }: ReadParams): BodyActions | undefined {
  if (budget.remaining <= 0) {
    return undefined;
  }
  budget.remaining -= 1;
  const { sentenceParts, part, clause, isOption, context } = params;
  const read = (inner: Omit<PartParams, "sentenceParts">) => readParts({ budget, sentenceParts, context, ...inner });
  const known = findPart(params);
  if (known !== undefined) {
    return known;
  }
  if (part === ACTION.value && clause.template.startsWith("activate the effect below")) {
    return readRepeatedAction({ clause, read: (base) => findPart({ sentenceParts, part, clause: base }) });
  }
  if (part === ACTION.value && params.isWholeSentence) {
    const actions = readSecurityChoice(clause);
    if (actions) {
      return { actions, cardIds: [] };
    }
  }
  if (part === ACTION.value && clause.template.endsWith("this effect's level maximum")) {
    return readLevelAdjustment({ clause, read: (base) => findPart({ sentenceParts, part, clause: base }) });
  }
  const choices = part === ACTION.value ? splitChoices(clause) : undefined;
  if (choices) {
    const options = choices.options.map((option) => read({ part, clause: option }));
    const known = joinParts(options);
    return (
      known && {
        actions: [
          {
            kind: "Modal",
            choose: choices.choose,
            options: options.map((option) => option?.actions ?? []),
            ...(choices.isOptional && { optional: true }),
          },
        ],
        cardIds: known.cardIds,
      }
    );
  }
  const fallback = part === ACTION.value ? splitFallback(clause) : undefined;
  if (fallback) {
    const first = read({ part, clause: fallback.first });
    const rest = first && !laterSentence.test(fallback.rest.template) && read({ part, clause: fallback.rest });
    const lastKind = first?.actions.at(-1)?.kind;
    const isFailable = lastKind && failableKinds[fallback.condition.kind]?.includes(lastKind);
    return rest && isFailable && !rest.actions.some((action) => action.condition)
      ? joinParts([
          first,
          { ...rest, actions: applyLead({ part: CONDITION.value, lead: [toBranch(fallback)], actions: rest.actions }) },
        ])
      : undefined;
  }
  if (boundToWholeSentence.test(clause.template)) {
    return undefined;
  }
  const chain = splitClauseChain(clause);
  if (chain !== undefined) {
    return chain.some(({ template }) => template.startsWith("by "))
      ? undefined
      : readChain({ ...params, budget, chain });
  }
  const sentences = part === ACTION.value ? splitSentences(clause) : undefined;
  if (sentences) {
    return readChain({ ...params, budget, chain: sentences });
  }
  const timed = splitLeadingDuration(clause);
  if (timed) {
    const { duration, rest: action } = timed;
    return readParts({
      budget,
      sentenceParts,
      part,
      clause: { ...action, template: `${action.template} ${duration}` },
      isOption,
      context,
    });
  }
  const leading = splitLeadingClause(clause);
  if (leading === undefined) {
    const shared = part === ACTION.value ? splitSharedDuration(clause) : undefined;
    if (shared) {
      return joinParts(shared.map((action) => read({ part, clause: action })));
    }
    for (const joined of splitJoinedActions(clause)) {
      const timedParts = part === ACTION.value ? shareDuration(joined) : joined;
      const found = joinParts(timedParts.map((action) => read({ part, clause: action })));
      if (found !== undefined) {
        return found;
      }
    }
    return undefined;
  }
  const watchesEvent = part === SentencePart.CONTINUOUS_ACTION.value && leading.part === TRIGGER.value;
  const canContinue = splitChoices(leading.rest) ?? (watchesEvent && splitLaterActions(leading.rest));
  if (laterSentence.test(leading.rest.template) && !canContinue) {
    return undefined;
  }
  let lead = findPart({ sentenceParts, part: leading.part, clause: leading.lead });
  if (!lead && watchesEvent) {
    const watcher = readPrintedWatcher(leading.lead);
    const actions = watcher ? [watcher] : readPrintedPart({ part: leading.part, clause: leading.lead });
    lead = actions && { actions, cardIds: [] };
  }
  if (!lead) {
    return undefined;
  }
  const rest = readParts({
    budget,
    sentenceParts,
    part: getRestPart({ part, leading }),
    clause: leading.rest,
    context: getLeadContext({ lead: leading.lead, actions: lead.actions, context }),
  });
  if (leading.part === CONDITION.value && rest?.actions.some((action) => action.condition)) {
    return undefined;
  }
  return (
    rest && {
      actions: applyLead({ part: leading.part, lead: lead.actions, actions: rest.actions }),
      cardIds: [...lead.cardIds, ...rest.cardIds],
    }
  );
}

type ChainParams = ReadParams & { chain: readonly ClauseTemplate[] };

function readChain({ chain, context, isOption, budget, sentenceParts, part }: ChainParams): BodyActions | undefined {
  const known: (BodyActions | undefined)[] = [];
  let current = context;
  for (const [position, clause] of chain.entries()) {
    const read = readParts({ budget, sentenceParts, part, clause, isOption, context: current });
    const found = /^(?:it|that digimon) /.test(chain[position + 1]?.template ?? "") ? bindPlayedCard(read) : read;
    const subject = found && getChosenSubject(found.actions);
    known.push(found);
    current = { ...context, subject };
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

function splitLaterActions(clause: ClauseTemplate): ClauseTemplate[] | undefined {
  return splitClauseChain(clause) ?? splitSentences(clause);
}

function toBranch({ condition }: { condition: Condition }): Action {
  return { kind: "ConditionalBranch", condition, ifTrue: [] };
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
  isAllTurns,
  context,
}: Params): BodyActions | undefined {
  if (part === ACTION.value && isTimeless(clause.template)) {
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
  const granted = part === ACTION.value ? readTimedKeywords(normalizeSentencePart(wording.template)) : undefined;
  if (granted) {
    return { actions: granted, cardIds: [] };
  }
  if (isWholeSentence && part === SentencePart.CONTINUOUS_ACTION.value) {
    const actions = readContinuousActions({ ...wording, isAllTurns });
    if (actions) {
      return { actions, cardIds: [] };
    }
  }
  const action =
    (part === ACTION.value ? readDnaAction({ clause, isOption }) : undefined) ??
    readPrintedEvolution({ part, ...wording }) ??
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

type LeadParams = { part: SentencePart; lead: readonly Action[]; actions: Action[] };

function applyLead({ part, lead, actions }: LeadParams): Action[] {
  if (part === TRIGGER.value) {
    return lead.map((watcher) => ({ ...watcher, actions: actions.map(followWatcher(watcher)) }) as Action);
  }
  const [holder] = lead;
  if (part === CONDITION.value) {
    return actions.map((action) => ({ ...action, condition: holder?.condition }) as Action);
  }
  const paid = actions.length === 1 ? actions[0] : { kind: "CostGatedBlock", actions };
  return [{ ...paid, cost: holder?.cost, optional: true, abortOnDecline: true } as Action];
}
