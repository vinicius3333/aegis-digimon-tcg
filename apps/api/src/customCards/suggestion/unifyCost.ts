import { isFields } from "#api/customCards/suggestion/isFields";

type Fields = Record<string, unknown>;

const heldZones: ReadonlySet<unknown> = new Set(["digivolutionCards", "linked"]);
const anyOwnDigimon = '{"kind":["Digimon"]}';
const restackWording = /\btop (?:stacked )?card.*\bbottom digivolution card/i;
const returnWordings: readonly (readonly [RegExp, string])[] = [
  [/top or bottom of/i, "deckTopOrBottom"],
  [/bottom of/i, "deckBottom"],
  [/top of/i, "deckTop"],
  [/to (?:the|your|its owner's) hand/i, "hand"],
];

export function unifyCost({ count, controller, ...cost }: Fields): Fields {
  if (cost.kind === "trashSecurityTop") {
    return { kind: "SecurityManipulation", op: "trashTop", amount: count ?? 1 };
  }
  const payment: Fields = {
    ...cost,
    ...(isFields(cost.target) && { target: unifyPaidCards(cost.target) }),
    ...(count !== undefined && count !== 1 && { count }),
    ...(controller !== undefined && controller !== "mine" && { controller }),
  };
  if (cost.kind === "place") {
    return restackWording.test(String(cost.raw))
      ? { kind: "placeOwnTopAtStackBottom", target: payment.target }
      : unifyPlacedCost(payment);
  }
  if (cost.kind === "trash" && isTopSecurity(payment.target)) {
    return { kind: "SecurityManipulation", op: "trashTop", amount: payment.target.count };
  }
  if (cost.kind === "return" && cost.to === undefined) {
    const wording = returnWordings.find(([pattern]) => pattern.test(String(cost.raw)));
    return { ...payment, ...(wording && { to: wording[1] }) };
  }
  return payment;
}

function unifyPaidCards({ from, ...target }: Fields): Fields {
  if (!isFields(target.filter)) {
    return { ...target, from };
  }
  const { controller, isSelfRef, position, sameHost, ...filter } = target.filter;
  const zone = filter.zone ?? (Array.isArray(from) && from.length === 1 ? from[0] : undefined);
  const isRepeated = from === undefined || JSON.stringify(from) === JSON.stringify([zone]);
  const isHeld = heldZones.has(zone) || filter.hostFilter !== undefined;
  const { isSelf, ...chosen } = target;
  if (JSON.stringify(filter.hostFilter) === anyOwnDigimon) {
    delete filter.hostFilter;
  }
  return {
    ...(isHeld ? chosen : { ...chosen, isSelf }),
    ...(!isRepeated && { from }),
    filter: {
      ...filter,
      ...(zone !== undefined && { zone }),
      ...(position !== "top" && { position }),
      ...(target.count !== 1 && { sameHost }),
      ...(isHeld && isSelfRef === true && { hostFilter: { isSelfRef } }),
      ...(!isHeld && { controller, isSelfRef }),
    },
  };
}

function unifyPlacedCost({ destination, position, host, underFilter, ...cost }: Fields): Fields {
  const receiver = isFields(host) ? host.filter : underFilter;
  const { excludeSelf: _, ...filter } = isFields(receiver) ? receiver : {};
  return {
    ...cost,
    ...(destination !== "digivolutionStack" && { destination }),
    ...(position !== "bottom" && { position }),
    ...(typeof host === "string" && host !== "self" && host !== "target" && { host }),
    ...(Object.keys(filter).length > 0 && filter.isSelfRef !== true && { underFilter: filter }),
  };
}

function isTopSecurity(target: unknown): target is Fields {
  return (
    isFields(target) &&
    target.orFilters === undefined &&
    isFields(target.filter) &&
    target.filter.zone === "security" &&
    target.filter.position === undefined &&
    target.filter.controller === "mine"
  );
}
