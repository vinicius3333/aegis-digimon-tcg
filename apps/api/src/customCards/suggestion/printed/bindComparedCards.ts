import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import { ComparedCard } from "#api/customCards/suggestion/printed/ComparedCard";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";
import { spareChosenCard } from "#api/customCards/suggestion/printed/spareChosenCard";
import { singleSubjectEvents } from "#api/customCards/suggestion/printed/singleSubjectEvents";

type Params = { actions: readonly Action[]; cost?: Cost; event?: string; isChosen?: boolean };
type BoundActions = { actions: Action[]; cost: Cost | undefined };

const { SOURCE, CHOSEN, PLAYED, TRASHED, MOVED } = ComparedCard;
const comparison =
  /"(?:relativeTo|relativeToSource|relativeToFilter|digivolutionCardsCompareToSource|dpLessOrEqualToSuspendedDigimon)":/;
const reference = /"selectionRef":"([^"]+)"/g;
const looseKinds: ReadonlySet<Action["kind"]> = new Set([
  "Link",
  "PlaceUnder",
  "PlayWithoutCost",
  "RevealAdd",
  "UseOptionWithoutCost",
]);
const comparedCards: ReadonlySet<string> = new Set(Object.values(ComparedCard).map(({ value }) => value));

export function bindComparedCards({ actions, cost, event, isChosen = false }: Params): BoundActions | undefined {
  const bound: Action[] = [];
  let paid = cost;
  for (const written of actions) {
    const hasChosen = isChosen || bound.some(bindsChosen);
    const action = bindInner({ action: written, event, isChosen: hasChosen });
    if (!action) {
      return undefined;
    }
    const [card, other] = listComparedCards(action);
    if (other || (card && isLasting(action))) {
      return undefined;
    }
    if (card === SOURCE.value) {
      bound.push(select({ target: selfTarget, bindAs: card }), action);
      continue;
    }
    if (card === CHOSEN.value && !hasChosen) {
      if (!event || !singleSubjectEvents.has(event) || bound.some((before) => "target" in before)) {
        return undefined;
      }
      bound.push(select({ target: { filter: {}, count: 1, sourceRef: "triggerSubject" }, bindAs: card }), action);
      continue;
    }
    if (card === PLAYED.value || (card === MOVED.value && !action.cost && !paid)) {
      const source = bound.pop();
      const named = source && bindSource({ source, card });
      const compared = named && rewriteComparison({ action, card, name: named.name });
      if (!compared) {
        return undefined;
      }
      bound.push(named.source, compared);
      continue;
    }
    if (card === TRASHED.value || card === MOVED.value) {
      const used = action.cost ?? paid;
      const named = typeof used === "object" && bindCost({ cost: used, card });
      const compared = named && rewriteComparison({ action, card, name: card });
      if (!compared) {
        return undefined;
      }
      paid = action.cost ? paid : named;
      bound.push(action.cost ? ({ ...compared, cost: named } as Action) : compared);
      continue;
    }
    bound.push(action);
  }
  const spared = spareChosenCard(bound);
  return spared && { actions: spared, cost: paid };
}

type InnerParams = { action: Action; event: string | undefined; isChosen: boolean };

function bindInner({ action, event, isChosen }: InnerParams): Action | undefined {
  if (!comparison.test(JSON.stringify(action))) {
    return action;
  }
  if (action.kind === "SubTrigger") {
    const inner = bindComparedCards({ actions: action.actions, event: action.event });
    return inner && { ...action, actions: inner.actions };
  }
  if (action.kind === "CostGatedBlock") {
    const inner = bindComparedCards({ actions: action.actions, cost: action.cost, event, isChosen });
    return inner && ({ ...action, actions: inner.actions, cost: inner.cost } as Action);
  }
  if (action.kind === "Modal") {
    const options = action.options.map((option) => bindComparedCards({ actions: option, event, isChosen })?.actions);
    const known = options.filter((option) => option !== undefined);
    return known.length === options.length ? { ...action, options: known } : undefined;
  }
  return looseKinds.has(action.kind) || "into" in action ? undefined : action;
}

function listComparedCards(action: Action): string[] {
  const own =
    action.kind === "SubTrigger" || action.kind === "CostGatedBlock"
      ? { ...action, actions: [] }
      : { ...action, options: [] };
  const cards = [...JSON.stringify(own).matchAll(reference)].map(([, card = ""]) => card);
  return [...new Set(cards)].filter((card) => comparedCards.has(card));
}

function isLasting(action: Action): boolean {
  return (
    action.kind === "Aura" ||
    "sourceFilter" in action ||
    "gainedActions" in action ||
    ("duration" in action && action.duration === "permanent")
  );
}

function bindsChosen(action: Action): boolean {
  return action.kind === "SelectBind" && action.target.bindAs === CHOSEN.value;
}

function select({ target, bindAs }: { target: Target; bindAs: string }): Action {
  return { kind: "SelectBind", target: { ...target, bindAs } };
}

type SourceParams = { source: Action; card: string };

function bindSource({ source, card }: SourceParams): { source: Action; name: string } | undefined {
  if (!("target" in source) || source.target?.count !== 1) {
    return undefined;
  }
  if (card === PLAYED.value && source.kind === "PlayWithoutCost") {
    const name = source.bindResultAs ?? card;
    return { source: { ...source, bindResultAs: name }, name };
  }
  return card === MOVED.value && source.kind === "Return" && !source.storeAs
    ? { source: { ...source, storeAs: card }, name: card }
    : undefined;
}

type CostParams = { cost: Cost; card: string };

function bindCost({ cost, card }: CostParams): Cost | undefined {
  if (cost.target?.count !== 1 || cost.storeAs || cost.bindResultAs) {
    return undefined;
  }
  if (card === TRASHED.value) {
    return cost.kind === "trash" && cost.target.filter.zone === "hand" ? { ...cost, bindResultAs: card } : undefined;
  }
  return cost.kind === "return" || cost.kind === "place" ? { ...cost, storeAs: card } : undefined;
}

type RewriteParams = { action: Action; card: string; name: string };

function rewriteComparison({ action, card, name }: RewriteParams): Action | undefined {
  const target = "target" in action ? action.target : undefined;
  const { relativeTo, ...filter } = target?.filter ?? {};
  if (!relativeTo || relativeTo.selectionRef !== card) {
    return undefined;
  }
  const look = card === TRASHED.value ? { relativeTo } : getNamedLook({ relativeTo, card, name });
  return look && ({ ...action, target: { ...target, filter: { ...filter, ...look } } } as Action);
}

type NamedParams = { relativeTo: NonNullable<Filter["relativeTo"]>; card: string; name: string };

function getNamedLook({ relativeTo: { attr, op }, card, name }: NamedParams): Filter | undefined {
  if (card === MOVED.value) {
    return attr === "level" && op === "lte" ? { levelLte: name } : undefined;
  }
  if (attr === "dp") {
    return { dp: { op, valueFrom: name, valueField: "dp" } };
  }
  return attr === "playCost" && op === "lte" ? { playCost: { lteBindResult: name } } : undefined;
}
