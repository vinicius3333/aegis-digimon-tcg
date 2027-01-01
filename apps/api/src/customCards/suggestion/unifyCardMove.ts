import { isFields } from "#api/customCards/suggestion/isFields";

type Fields = Record<string, unknown>;

const linkSources = "digivolutionCards,hand";
const tamerZones: ReadonlySet<unknown> = new Set(["underTamer", "digivolutionCardsUnderTamers"]);
const unifiers: Readonly<Record<string, (action: Fields) => Fields>> = {
  Battle: ({ defender, target, ...battle }) => ({ ...battle, target: target ?? defender }),
  DeDigivolve: ({ stopAtLevel, ...action }) => ({ ...action, ...(stopAtLevel !== 3 && { stopAtLevel }) }),
  Digivolve: unifyDigivolution,
  Link: unifyLink,
  MindLink: unifyMindLink,
  PlaceUnder: unifyPlacement,
  PlayToken: ({ tokens, ...action }) => ({
    ...action,
    tokens: Array.isArray(tokens) ? tokens.map(getTokenName) : tokens,
  }),
  PlayWithoutCost: ({ from, ...action }) => ({
    ...action,
    ...(from !== undefined && {
      from: Array.isArray(from) ? from.map(unifyTamerZone) : from,
    }),
  }),
  RevealAdd: ({ add, ...action }) => ({ ...action, add: Array.isArray(add) ? add.map(unifySlot) : add }),
  SecurityManipulation: unifySecurityMove,
};

export function unifyCardMove(action: Fields): Fields {
  return unifiers[String(action.kind)]?.(action) ?? action;
}

function unifyTamerZone(zone: unknown): unknown {
  return tamerZones.has(zone) ? "underTamers" : zone;
}

function unifyDigivolution({ into, ignoreReqs, ignoreRequirements, allowNoTarget: _, ...action }: Fields): Fields {
  const { filter, count: __, ...result } = isFields(into) ? into : {};
  return {
    ...action,
    ...(into !== undefined && { into: isFields(filter) ? withoutOwner(filter) : result }),
    ...((ignoreReqs === true || ignoreRequirements === true) && { ignoreRequirements: true }),
  };
}

function unifyLink({ target, from, recipient, ...action }: Fields): Fields {
  const { source, filter, ...material } = isFields(target) ? target : {};
  const { hasLinkRequirement: _, hostFilter, zone, ...cards } = isFields(filter) ? filter : {};
  const zones = from ?? (zone === undefined ? undefined : [zone].flat());
  const isOwnStack = source === "thisDigimon" || JSON.stringify(hostFilter) === '{"isSelfRef":true}';
  const isDefault = Array.isArray(zones) && [...zones].sort().join() === linkSources;
  return {
    ...action,
    target: { ...material, filter: { ...cards, ...(!isOwnStack && hostFilter !== undefined && { hostFilter }) } },
    ...(zones !== undefined && !isDefault && { from: zones }),
    ...(isFields(recipient) && !isSelf(recipient.filter) && { recipient: unifyRecipient({ recipient, action }) }),
  };
}

function unifyRecipient({ recipient, action }: { recipient: Fields; action: Fields }): Fields {
  if (action.allowBreedingRecipient !== true || !isFields(recipient.filter)) {
    return recipient;
  }
  const { orFilters: _, ...chosen } = recipient;
  const { zone: __, ...filter } = recipient.filter;
  return { ...chosen, filter };
}

function unifyMindLink({ target, ...action }: Fields): Fields {
  const { upTo: _, ...chosen } = isFields(target) ? target : {};
  const { trait, ...filter } = isFields(chosen.filter) ? chosen.filter : {};
  const nameOrTrait = trait === undefined ? {} : { nameOrTrait: [{ tokens: trait, match: "trait" }] };
  return { ...action, target: { ...chosen, filter: { ...filter, ...nameOrTrait } } };
}

function unifyPlacement({ target, from, underFilter, position, ...action }: Fields): Fields {
  const { from: source, filter, ...chosen } = isFields(target) ? target : {};
  const { zone, ...cards } = isFields(filter) ? filter : {};
  const printedZones = from ?? source ?? (zone === undefined ? undefined : [zone].flat());
  const zones = Array.isArray(printedZones) ? printedZones.map(unifyTamerZone) : printedZones;
  const { excludeToken: _, ...host } = isFields(underFilter) ? underFilter : {};
  return {
    ...action,
    target: { ...chosen, filter: cards },
    ...(zones !== undefined && { from: zones }),
    ...(isFields(underFilter) && !isSelf(underFilter) && { underFilter: host }),
    ...(position !== "top" && { position }),
  };
}

function unifySecurityMove({ op, source, faceUp, position, amount, toTop, ...action }: Fields): Fields {
  const isFlip = op === "flipFaceUp" || op === "flipUp";
  const isPlacement = op === "addBottom" && isFields(source) && isSelf(source.filter);
  const isRepeated = position === "bottom" && toTop === false;
  return {
    ...action,
    op: isFlip ? "flipUp" : isPlacement ? "placeAsSecurity" : op,
    ...((isPlacement || toTop === false) && { toTop: false }),
    ...(source !== undefined && !(isFields(source) && isSelf(source.filter)) && { source }),
    ...(faceUp === true && { faceUp }),
    ...(position !== undefined && !isRepeated && { position }),
    ...((amount !== undefined || isFlip) && { amount: amount ?? 1 }),
  };
}

function unifySlot(slot: unknown): unknown {
  if (!isFields(slot)) {
    return slot;
  }
  const { to, underFilter, costBudget, payCost, ...spec } = slot;
  const isUnderTamer = to === "underTamer";
  const others = Array.isArray(spec.orDispositions) ? (spec.orDispositions as unknown[]) : [];
  const isUsed = [slot, ...others].some((place) => isFields(place) && place.to === "useOption");
  return {
    ...spec,
    ...(to !== undefined && { to: isUnderTamer ? "placeUnder" : to }),
    ...(isUnderTamer
      ? { underFilter: underFilter ?? { controller: "mine", kind: ["Tamer"] } }
      : underFilter !== undefined && { underFilter }),
    ...(costBudget !== undefined && { totalPlayCostBudget: costBudget }),
    ...((isUsed ? payCost !== false : payCost === true) && { payCost: true }),
  };
}

function getTokenName(token: unknown): unknown {
  const name = isFields(token) ? token.name : token;
  return typeof name === "string" ? name.replace(/ Token$/, "") : name;
}

function withoutOwner({ controller: _, controllerDefault: __, zone: ___, ...filter }: Fields): Fields {
  return filter;
}

function isSelf(filter: unknown): boolean {
  return isFields(filter) && filter.isSelfRef === true;
}
