import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import { ComparedCard } from "#api/customCards/suggestion/printed/ComparedCard";
import { compareToPlayedCard } from "#api/customCards/suggestion/printed/compareToPlayedCard";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";
import { spareChosenCard } from "#api/customCards/suggestion/printed/spareChosenCard";
import { singleSubjectEvents } from "#api/customCards/suggestion/printed/singleSubjectEvents";
import { trashBeforeColors } from "#api/customCards/suggestion/printed/trashBeforeColors";

type Params = { actions: readonly Action[]; cost?: Cost; event?: string; isChosen?: boolean };
type BoundActions = { actions: Action[]; cost: Cost | undefined };

const { SOURCE, CHOSEN, PLAYED, TRASHED, MOVED } = ComparedCard;
const comparison =
  /"(?:relativeTo|relativeToSource|relativeToFilter|digivolutionCardsCompareToSource|sameNameAsSelection|sameOrientationAsSource|dpLessOrEqualToSuspendedDigimon)":/;
const sharedColor =
  /^(?=.*"sharesColorWithControllersFieldDigimon":).*"kind":"(?:Link|PlaceUnder|RevealAdd|UseOptionWithoutCost|Digivolve|DnaDigivolve)"/;
const trashedLook = /"(?:AddDPFromTrashedCard|colorFromLastTrashed)"/;
const reference = /"(?:selectionRef|sameNameAsSelection)":"([^"]+)"/g;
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
    const hasChosen = isChosen || bound.some(bindsChosen) || choosesFirst(written);
    const isTriggered = event === "whenPlayed" && !hasChosen && !bound.some(({ kind }) => kind === "PlayWithoutCost");
    const action = bindInner({
      action: isTriggered ? compareToPlayedCard({ action: written, isLoose: looseKinds.has(written.kind) }) : written,
      event,
      isChosen: hasChosen,
    });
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
    const host = card === CHOSEN.value && !hasChosen ? getCostHost(action.cost ?? paid) : undefined;
    const aboutHost = host && compareWithHost({ action, host });
    if (aboutHost) {
      bound.push(aboutHost);
      continue;
    }
    const isTrigger = card === PLAYED.value && event === "whenPlayed" && !bound.some((before) => "target" in before);
    if ((card === CHOSEN.value && !hasChosen) || isTrigger) {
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
      const isSeen = typeof used === "object" && (used.kind === "trash" || isLooseReturn({ cost: used, action }));
      const named = typeof used === "object" && bindCost({ cost: used, card, isSeen });
      const compared = named && (isSeen ? action : rewriteComparison({ action, card, name: card }));
      if (!compared) {
        return undefined;
      }
      paid = action.cost ? paid : named;
      bound.push(action.cost ? ({ ...compared, cost: named } as Action) : compared);
      continue;
    }
    bound.push(action.kind !== "Return" && isBoundBySuspension(action) ? payFirst(action) : action);
  }
  const spared = spareChosenCard(bound);
  return spared && { actions: spared.flatMap(trashBeforeColors), cost: paid };
}

type InnerParams = { action: Action; event: string | undefined; isChosen: boolean };

function bindInner({ action, event, isChosen }: InnerParams): Action | undefined {
  const text = JSON.stringify(action);
  if (!comparison.test(text) && !trashedLook.test(text)) {
    return sharedColor.test(text) ? undefined : action;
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
  const text = JSON.stringify(own);
  const cards = [...text.matchAll(reference)].map(([, card = ""]) => card);
  if (trashedLook.test(text)) {
    cards.push(TRASHED.value);
  }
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

function isBoundBySuspension(action: Action): boolean {
  return "target" in action && action.target?.filter?.dpLessOrEqualToSuspendedDigimon === true;
}

function bindsChosen(action: Action): boolean {
  return action.kind === "SelectBind" && action.target.bindAs === CHOSEN.value;
}

function choosesFirst(action: Action): boolean {
  const [first] = action.kind === "ConditionalBranch" && !action.ifFalse ? action.ifTrue : [];
  return first !== undefined && bindsChosen(first);
}

function select({ target, bindAs }: { target: Target; bindAs: string }): Action {
  return { kind: "SelectBind", target: { ...target, bindAs } };
}

function getCostHost(cost: Action["cost"]): string | undefined {
  const costs = typeof cost === "object" ? [cost, ...(cost.costs ?? [])] : [];
  return costs.find(({ bindHostAs }) => bindHostAs)?.bindHostAs;
}

function compareWithHost({ action, host }: { action: Action; host: string }): Action | undefined {
  const target = "target" in action ? action.target : undefined;
  const relativeTo = target?.filter?.relativeTo;
  const filter = relativeTo && { ...target?.filter, relativeTo: { ...relativeTo, selectionRef: host } };
  return filter && payFirst({ ...action, target: { ...target, filter } } as Action);
}

function payFirst(action: Action): Action {
  const { cost, optional: _, abortOnDecline: __, ...effect } = action as Action & { abortOnDecline?: boolean };
  return cost
    ? ({ kind: "CostGatedBlock", cost, optional: true, abortOnDecline: true, actions: [effect] } as Action)
    : action;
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

function isLooseReturn({ cost, action }: { cost: Cost; action: Action }): boolean {
  const { relativeTo } = ("target" in action && action.target?.filter) || {};
  const isLevelCap = relativeTo?.attr === "level" && relativeTo.op === "lte";
  return cost.kind === "return" && cost.target?.filter.zone === "trash" && action.kind === "Delete" && !isLevelCap;
}

type CostParams = { cost: Cost; card: string; isSeen: boolean };

function bindCost({ cost, card, isSeen }: CostParams): Cost | undefined {
  if (cost.target?.count !== 1 || cost.storeAs || (cost.bindResultAs && cost.bindResultAs !== card)) {
    return undefined;
  }
  if (cost.kind === "trash") {
    return cost.target.filter.zone === "hand" ? { ...cost, bindResultAs: card } : undefined;
  }
  if (card === TRASHED.value) {
    return undefined;
  }
  return isSeen
    ? { ...cost, bindResultAs: card }
    : cost.kind === "return" || cost.kind === "place"
      ? { ...cost, storeAs: card }
      : undefined;
}

type RewriteParams = { action: Action; card: string; name: string };

function rewriteComparison({ action, card, name }: RewriteParams): Action | undefined {
  const target = "target" in action ? action.target : undefined;
  const { relativeTo, ...filter } = target?.filter ?? {};
  if (!relativeTo || relativeTo.selectionRef !== card) {
    return undefined;
  }
  const look = getNamedLook({ relativeTo, card, name, kind: action.kind });
  return (
    look &&
    ({
      ...action,
      ...(action.kind === "Return" && "levelEq" in look && { allowCostWithoutTarget: true }),
      target: { ...target, filter: { ...filter, ...look } },
    } as Action)
  );
}

type NamedParams = {
  relativeTo: NonNullable<Filter["relativeTo"]>;
  card: string;
  name: string;
  kind: Action["kind"];
};

function getNamedLook({ relativeTo: { attr, op }, card, name, kind }: NamedParams): Filter | undefined {
  if (card === MOVED.value) {
    const look = op === "lte" ? { levelLte: name } : { levelEq: name };
    return attr === "level" && (op === "lte" || (op === "eq" && (kind === "Delete" || kind === "Return")))
      ? look
      : undefined;
  }
  if (attr === "dp") {
    return { dp: { op, valueFrom: name, valueField: "dp" } };
  }
  return attr === "playCost" && op === "lte" ? { playCost: { lteBindResult: name } } : undefined;
}
