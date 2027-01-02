import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import type { ZoneRef } from "@aegis/shared/effects/ir/filters/zones";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { includeBreedingArea } from "#api/customCards/suggestion/printed/includeBreedingArea";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { playSourcePatterns } from "#api/customCards/suggestion/printed/playSourcePatterns";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readPlaySource } from "#api/customCards/suggestion/printed/readPlaySource";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

type CardKindName = NonNullable<Filter["kind"]>[number];

const linkZones: ReadonlySet<ZoneRef> = new Set(["hand", "trash", "digivolutionCards"]);
const hostKinds: ReadonlySet<CardKindName> = new Set(["Digimon", "Tamer"]);
const ownKinds: Readonly<Record<string, CardKindName>> = { "this digimon": "Digimon", "this tamer": "Tamer" };
const paymentWords = "(?:without paying the cost|with the (?:link )?cost reduced by (?<reduction>#))";
const linked = new RegExp(
  `^(?<choice>you may )?link (?:(?<self>this (?:card|digimon|tamer))(?: or (?<others># \\{cards\\}) from (?<pool>hand|trash))?|(?<cards>(?<upTo>up to )?# (?:\\{cards\\}|cards?))(?<distinct> with different names)? from (?<source>${playSourcePatterns.any}))(?: (?:to|with) (?<recipient>this (?:digimon|tamer)|(?<each>any of )your \\{cards\\}|# of (?:your \\{cards\\}|(?<given>those digimon)))(?<anywhere> on the field)?)?(?<payment> ${paymentWords})?$`,
);

export function readPrintedLink({ clause, subject, cardPlace }: PrintedPartParams): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: linked });
  const recipient = readRecipient({ printed, subject });
  const isPlaced = cardPlace && cardPlace !== CardPlace.HAND.value;
  const ownKind = printed?.self && ownKinds[printed.self.text];
  const isInPlay = !cardPlace || cardPlace === CardPlace.MAIN.value;
  const { excludeSelf, kind: recipientKinds } = recipient?.recipient?.filter ?? {};
  const isLinkable = ownKind ? isInPlay && (excludeSelf || recipientKinds?.includes(ownKind) === false) : isPlaced;
  if (!printed || recipient === undefined || (printed.self && (!isLinkable || !recipient.recipient))) {
    return undefined;
  }
  const { choice, self, distinct, anywhere, payment, reduction } = printed;
  const material = self ? readOwnMaterial(printed) : readMaterial(printed);
  return (
    material && {
      kind: "Link",
      ...material,
      ...(recipient.recipient && {
        recipient: anywhere ? includeBreedingArea(recipient.recipient) : recipient.recipient,
        ...(anywhere && { allowBreedingRecipient: true }),
      }),
      ...(printed.each && material.target.count !== 1 && { recipientPerCard: true }),
      ...(distinct && { differentNames: true }),
      ...(reduction && { costDelta: -(getPrintedCount(reduction) ?? 0) }),
      ...(payment && !reduction && { payCost: false }),
      ...(choice && { optional: true }),
    }
  );
}

type RecipientParams = { printed: Record<string, FoldedClause | undefined> | undefined; subject: Target | undefined };

function readRecipient({ printed, subject }: RecipientParams): { recipient?: Target } | undefined {
  const clause = printed?.recipient;
  if (!clause) {
    return { recipient: { filter: { controller: "mine", kind: ["Digimon"] }, count: 1 } };
  }
  if (ownKinds[clause.text]) {
    return {};
  }
  if (printed?.given) {
    return subject?.sourceRef === "triggerSubject" && getPrintedCount(clause) === 1
      ? { recipient: { filter: {}, count: 1, sourceRef: "triggerSubject" } }
      : undefined;
  }
  const recipient = readPrintedTarget({
    clause: printed?.each ? { ...clause, text: "# of your {cards}", values: [1] } : clause,
  });
  return recipient?.count === 1 && recipient.filter.kind?.every((kind) => hostKinds.has(kind))
    ? { recipient }
    : undefined;
}

type Material = { target: Target; from?: ZoneRef[] };
type OwnMaterialParams = Partial<Record<"others" | "pool", FoldedClause>>;

function readOwnMaterial({ others, pool }: OwnMaterialParams): Material | undefined {
  const [filter] = others?.filters ?? [];
  const zone = pool?.text === "hand" ? "hand" : "trash";
  if (!others) {
    return { target: selfTarget };
  }
  return filter && getPrintedCount(others) === 1
    ? {
        target: { ...selfTarget, orFilters: [{ ...filter, controller: "mine", zone }] },
        from: [zone],
      }
    : undefined;
}

type MaterialParams = Partial<Record<"cards" | "source" | "upTo", FoldedClause>>;

function readMaterial({ cards, source, upTo }: MaterialParams): Material | undefined {
  const count = getPrintedCount(cards);
  const filter = cards?.filters[0] ?? {};
  const known = readPlaySource({ clause: source });
  return known?.from.every((zone) => linkZones.has(zone)) && count !== undefined
    ? {
        target: {
          filter: { ...filter, controller: "mine", ...known.facts },
          count,
          ...(upTo && { upTo: true }),
          ...(known.isOwnStack && { source: "thisDigimon" }),
        },
        from: known.from,
      }
    : undefined;
}
