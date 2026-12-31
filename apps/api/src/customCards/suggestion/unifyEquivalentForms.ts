import { isFields } from "#api/customCards/suggestion/isFields";
import { unifyActionList } from "#api/customCards/suggestion/unifyActionList";
import { unifyCardMove } from "#api/customCards/suggestion/unifyCardMove";
import { unifyCost } from "#api/customCards/suggestion/unifyCost";
import { unifyWatcher } from "#api/customCards/suggestion/unifyWatcher";

type Fields = Record<string, unknown>;

const promptFields: ReadonlySet<string> = new Set([
  "allowCostWithoutTarget",
  "blocksCombatSuspend",
  "declineViaSelection",
  "drainTimingWindowDuringAttack",
  "forceSelection",
  "matchPredicate",
  "orderReturnedCards",
  "payCostBeforeOptional",
  "showsHandAndTrash",
]);
const impliedStates: Readonly<Record<string, Fields>> = {
  Attack: { suspended: false },
  Suspend: { suspended: false },
  Unsuspend: { suspended: true },
  TrashDigivolution: { digivolutionCards: "hasAny" },
};
const digivolvedKind = { kind: ["Digimon"] };
const fieldActions: ReadonlySet<unknown> = new Set(["Digivolve", "Return", "Unsuspend"]);
const stackKinds: ReadonlySet<unknown> = new Set([
  "selfDigivolutionStackHasColor",
  "selfDigivolutionStackHasTrait",
  "selfHasInDigivolutionCards",
]);
const subjectKinds: ReadonlySet<unknown> = new Set(["triggerSubjectHasColor", "triggerSubjectHasTrait"]);
const continuousTriggers: ReadonlySet<unknown> = new Set(["YourTurn", "OpponentsTurn", "AllTurns"]);

export function unifyEquivalentForms(script: unknown): unknown {
  const text = JSON.stringify(script);
  return JSON.parse(text, (key: string, value: unknown) =>
    promptFields.has(key) || (key === "bindHostAs" && !text.includes(`Ref":${JSON.stringify(value)}`))
      ? undefined
      : unifyValue({ key, value }),
  );
}

function unifyValue({ key, value }: { key: string; value: unknown }): unknown {
  if (Array.isArray(value)) {
    return unifyActionList(value);
  }
  return isFields(value) ? unifyFields({ key, fields: value }) : value;
}

function unifyFields({ key, fields }: { key: string; fields: Fields }): Fields {
  if (key === "condition" || key === "while" || stackKinds.has(fields.kind) || subjectKinds.has(fields.kind)) {
    return unifyStackCondition(fields);
  }
  if (key === "sourceFilter" || key === "triggerFilter") {
    return unifyWatched(withoutBattleArea(fields));
  }
  if (key === "cost") {
    return unifyCost(fields);
  }
  if (key === "scaling" && fields.unit === "digivolutionCards" && isFields(fields.filter)) {
    const { controller: _, controllerDefault: __, isSelfRef: ___, ...filter } = fields.filter;
    return { ...fields, filter };
  }
  if (key === "scaling" && fields.unit === "trash" && isFields(fields.filter)) {
    const { zone: _, ...filter } = fields.filter;
    return { ...fields, filter };
  }
  if (key === "scaling" && fields.unit === "cards" && isFields(fields.filter)) {
    return { ...fields, filter: withoutBattleArea(fields.filter) };
  }
  if (key === "into") {
    const { hasDnaDigivolutionRequirement: _, controller: __, controllerDefault: ___, zone: ____, ...into } = fields;
    return isFields(into.filter)
      ? { ...into, filter: withoutImplied({ filter: into.filter, implied: digivolvedKind }) }
      : withoutImplied({ filter: into, implied: digivolvedKind });
  }
  if (key === "target" && fields.sameTarget === true) {
    return { ...fields, filter: {} };
  }
  if (continuousTriggers.has(fields.trigger) && Array.isArray(fields.actions)) {
    const actions = (fields.actions as unknown[]).map(unifyLastingChange);
    const isLasting = actions.every((action) => isFields(action) && action.duration === "permanent");
    return { ...fields, actions: isLasting ? actions.sort(compareForms) : actions };
  }
  return fields.kind === undefined ? fields : unifyWatcher(unifyAction(fields));
}

function unifyWatched({ controllerDefault, controller = controllerDefault, ...filter }: Fields): Fields {
  return controller === undefined || controller === "any" || filter.isSelfRef === true
    ? filter
    : { ...filter, controller };
}

function unifyAction({ withoutSuspending, ...fields }: Fields): Fields {
  const action = unifyCardMove(
    unifyActionKind({ ...fields, ...(withoutSuspending === true && { withoutSuspending }) }),
  );
  const { cost, target, from } = action;
  if (action.optional === true && isFields(cost)) {
    const { optional: _, ...payment } = cost;
    action.cost = payment;
  }
  if (action.optional === true && isFields(target) && target.count === 1) {
    const { upTo: _, ...chosen } = target;
    action.target = chosen;
  }
  if (action.kind === "Return" && isOnly({ zones: from, zone: "trash" }) && isFields(action.target)) {
    delete action.from;
    action.target = { ...action.target, filter: { ...(action.target.filter as Fields), zone: "trash" } };
  }
  const isStackPlay = action.fromOwnDigivolutionStack === true || isOnly({ zones: from, zone: "digivolutionCards" });
  if (action.kind === "PlayWithoutCost" && isStackPlay) {
    return unifyStackPlay(action);
  }
  if (action.event === "whenSecurityRemoved" && isFields(action.sourceFilter)) {
    const { controller, ...watched } = action.sourceFilter;
    action.sourceFilter = controller === "mine" ? watched : action.sourceFilter;
  }
  if (action.event === "whenLinked" && action.sourceFilter === undefined && action.triggerFilter !== undefined) {
    const { triggerFilter, ...watcher } = action;
    return { ...watcher, sourceFilter: triggerFilter };
  }
  return action;
}

function unifyActionKind({ costDelta, costReduction, ...action }: Fields): Fields {
  const { kind, keyword, target } = action;
  if (kind === "trashSecurityTop") {
    const { count, ...trash } = action;
    return { ...trash, kind: "SecurityManipulation", op: "trashTop", amount: count ?? 1 };
  }
  if (kind === "Trash" && isFields(target) && isTopSecurity(target.filter)) {
    const { target: _, ...trash } = action;
    return { ...trash, kind: "SecurityManipulation", op: "trashTop", controller: "opponent", amount: target.count };
  }
  if (kind === "Search" && action.searchZone === "security" && isFields(action.filter)) {
    return { ...action, filter: withoutImplied({ filter: action.filter, implied: { zone: "security" } }) };
  }
  if (kind === "ReactivateEffect") {
    const { fromTrigger, count: _, ...activation } = action;
    const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
    return { ...activation, kind: "ActivateEffect", effectType: fromTrigger, target: self };
  }
  if (kind === "GainKeyword" && isFields(keyword) && keyword.keyword === "Recovery") {
    const { keyword: _, target: __, duration: ___, ...recovery } = action;
    return { ...recovery, kind: "Recover", amount: keyword.amount };
  }
  if (kind === "Prevent") {
    const { target: _, ...prevention } = action;
    return prevention;
  }
  const implied = impliedStates[String(kind)];
  return {
    ...action,
    ...(typeof costDelta === "number" && { reduceCost: -costDelta }),
    ...(costReduction !== undefined && { reduceCostBy: costReduction }),
    ...(fieldActions.has(kind) &&
      isFields(target) &&
      isFields(target.filter) && {
        target: { ...target, filter: withoutBattleArea(target.filter) },
      }),
    ...(implied &&
      isFields(target) && {
        target: { ...target, filter: withoutImplied({ filter: target.filter as Fields, implied }) },
      }),
  };
}

function withoutImplied({ filter, implied }: { filter: Fields; implied: Fields }): Fields {
  return Object.fromEntries(
    Object.entries(filter).filter(([key, value]) => JSON.stringify(implied[key]) !== JSON.stringify(value)),
  );
}

function unifyStackPlay({ fromOwnDigivolutionStack, target, from: _from, ...action }: Fields): Fields {
  if (!isFields(target) || !isFields(target.filter)) {
    return { ...action, target, fromOwnDigivolutionStack };
  }
  const { hostFilter, isSelfRef, zone: _, ...filter } = target.filter;
  const { isSelf: __, ...chosen } = target;
  const isOwn =
    fromOwnDigivolutionStack === true || isSelfRef === true || JSON.stringify(hostFilter) === '{"isSelfRef":true}';
  return {
    ...action,
    target: { ...chosen, filter: { ...filter, ...(!isOwn && hostFilter !== undefined && { hostFilter }) } },
    ...(isOwn && { fromOwnDigivolutionStack: true }),
  };
}

function unifyStackCondition({ nameOrTrait, ...condition }: Fields): Fields {
  const { kind, filter = { nameOrTrait } } = condition;
  if (kind === "opponentDeclinedTrash") {
    return { kind: "ifThisEffectDidNotAct" };
  }
  if (kind === "anyOf" && Array.isArray(condition.conditions)) {
    return mergeAlternatives(condition.conditions as Fields[]) ?? condition;
  }
  const isNamed = isFields(filter) && Object.keys(filter).join() === "nameOrTrait";
  if (stackKinds.has(kind)) {
    return { ...condition, kind: "selfDigivolutionStackMatchesFilter", filter };
  }
  if (subjectKinds.has(kind)) {
    return { ...condition, kind: "triggerSubjectMatchesFilter" };
  }
  if (kind === "selfTopHasText" && isNamed && isTraitOnly(filter.nameOrTrait)) {
    return { ...condition, kind: "selfHasTrait" };
  }
  const { countMin, count, ...others } = condition;
  const least = countMin ?? count;
  return kind === "youHave" || kind === "opponentHas"
    ? { ...others, ...(least !== undefined && least !== 1 && { count: least }) }
    : { ...condition, nameOrTrait };
}

function mergeAlternatives(conditions: readonly Fields[]): Fields | undefined {
  const [{ kind, ...first } = { kind: undefined }] = conditions;
  const isShared = (key: string) =>
    conditions.every((other) => other.kind === kind && Object.keys(other).length === 2 && key in other);
  if ("names" in first && isShared("names")) {
    return { kind, names: conditions.flatMap(({ names }) => names) };
  }
  return isShared("filter") ? { kind, filter: { or: conditions.map(({ filter }) => filter) } } : undefined;
}

function unifyLastingChange(action: unknown): unknown {
  return isFields(action) && action.duration === "forTheTurn" ? { ...action, duration: "permanent" } : action;
}

function withoutBattleArea({ zone, ...filter }: Fields): Fields {
  return zone === undefined || zone === "battleArea" || isOnly({ zones: zone, zone: "battleArea" })
    ? filter
    : { ...filter, zone };
}

function compareForms(first: unknown, second: unknown): number {
  return JSON.stringify(first) < JSON.stringify(second) ? -1 : 1;
}

function isTraitOnly(references: unknown): boolean {
  return Array.isArray(references) && references.every((reference: Fields) => reference.match === "trait");
}

function isTopSecurity(filter: unknown): boolean {
  return JSON.stringify(filter) === '{"controller":"opponent","zone":"security","position":"top"}';
}

function isOnly({ zones, zone }: { zones: unknown; zone: string }): boolean {
  return Array.isArray(zones) && zones.length === 1 && zones[0] === zone;
}
