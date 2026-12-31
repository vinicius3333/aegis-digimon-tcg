import { isFields } from "#api/customCards/suggestion/isFields";

type Fields = Record<string, unknown>;

const promptFields: ReadonlySet<string> = new Set([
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
const continuousTriggers: ReadonlySet<unknown> = new Set(["YourTurn", "OpponentsTurn", "AllTurns"]);

export function unifyEquivalentForms(script: unknown): unknown {
  return JSON.parse(JSON.stringify(script), (key: string, value: unknown) =>
    promptFields.has(key) ? undefined : unifyValue({ key, value }),
  );
}

function unifyValue({ key, value }: { key: string; value: unknown }): unknown {
  if (Array.isArray(value)) {
    return value.flatMap(unfoldBranch);
  }
  return isFields(value) ? unifyFields({ key, fields: value }) : value;
}

function unfoldBranch(action: unknown): unknown {
  return isFields(action) && action.kind === "ConditionalBranch" && !action.ifFalse && Array.isArray(action.ifTrue)
    ? action.ifTrue.map((inner: Fields) => ({ ...inner, condition: action.condition }))
    : action;
}

function unifyFields({ key, fields }: { key: string; fields: Fields }): Fields {
  if (key === "condition" || key === "while" || key === "conditions") {
    return unifyStackCondition(fields);
  }
  if (key === "sourceFilter" || key === "triggerFilter") {
    return withoutBattleArea(fields);
  }
  if (key === "scaling" && fields.unit === "digivolutionCards" && isFields(fields.filter)) {
    const { controller: _, controllerDefault: __, isSelfRef: ___, ...filter } = fields.filter;
    return { ...fields, filter };
  }
  if (key === "scaling" && fields.unit === "cards" && isFields(fields.filter)) {
    return { ...fields, filter: withoutBattleArea(fields.filter) };
  }
  if (key === "into") {
    const { hasDnaDigivolutionRequirement: _, controller: __, controllerDefault: ___, zone: ____, ...into } = fields;
    return into;
  }
  if (key === "target" && fields.sameTarget === true) {
    return { ...fields, filter: {} };
  }
  if (continuousTriggers.has(fields.trigger) && Array.isArray(fields.actions)) {
    return { ...fields, actions: (fields.actions as unknown[]).map(unifyLastingChange) };
  }
  return fields.kind === undefined ? fields : unifyAction(fields);
}

function unifyAction({ withoutSuspending, ...fields }: Fields): Fields {
  const action = unifyActionKind({ ...fields, ...(withoutSuspending === true && { withoutSuspending }) });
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
  if (action.kind === "PlayWithoutCost" && isOnly({ zones: from, zone: "digivolutionCards" })) {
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
    ...(implied && isFields(target) && { target: { ...target, filter: withoutImplied({ target, implied }) } }),
  };
}

function withoutImplied({ target, implied }: { target: Fields; implied: Fields }): Fields {
  return Object.fromEntries(
    Object.entries(target.filter as Fields).filter(
      ([key, value]) => implied[key] === undefined || implied[key] !== value,
    ),
  );
}

function unifyStackPlay({ fromOwnDigivolutionStack, target, ...action }: Fields): Fields {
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

function unifyStackCondition(condition: Fields): Fields {
  const { kind, filter } = condition;
  const isNamed = isFields(filter) && Object.keys(filter).join() === "nameOrTrait";
  if (kind === "selfDigivolutionStackHasTrait" && isNamed) {
    return { ...condition, kind: "selfDigivolutionStackMatchesFilter" };
  }
  if (kind === "selfTopHasText" && isNamed && isTraitOnly(filter.nameOrTrait)) {
    return { ...condition, kind: "selfHasTrait" };
  }
  const { countMin, count, ...others } = condition;
  const least = countMin ?? count;
  return kind === "youHave" || kind === "opponentHas"
    ? { ...others, ...(least !== undefined && least !== 1 && { count: least }) }
    : condition;
}

function unifyLastingChange(action: unknown): unknown {
  return isFields(action) && action.duration === "forTheTurn" ? { ...action, duration: "permanent" } : action;
}

function withoutBattleArea({ zone, ...filter }: Fields): Fields {
  return zone === undefined || zone === "battleArea" || isOnly({ zones: zone, zone: "battleArea" })
    ? filter
    : { ...filter, zone };
}

function isTraitOnly(references: unknown): boolean {
  return Array.isArray(references) && references.every((reference: Fields) => reference.match === "trait");
}

function isOnly({ zones, zone }: { zones: unknown; zone: string }): boolean {
  return Array.isArray(zones) && zones.length === 1 && zones[0] === zone;
}
