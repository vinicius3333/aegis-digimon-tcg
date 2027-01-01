import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readLooseDnaDigivolution } from "#api/customCards/suggestion/printed/readLooseDnaDigivolution";

const payment = "(?: (?:for (?:its|the)|by paying its) (?:dna digivolve )?cost)?";
const partner = String.raw`(?:and|with|may dna digivolve with) (?:another of your|(?:any|#) of your) (?<other>\{cards\})`;
const joined = new RegExp(
  String.raw`^(?:this digimon ${partner}(?: may dna digivolve)?|you may dna digivolve this digimon ${partner.replace("other", "joined")}|(?<pair># of your \{cards\}) may dna digivolve) into (?:(?:an? )?(?<into>\{cards\})(?: or (?:an? )?(?<alternative>\{cards\}))? from hand|(?<self>this card))${payment}$`,
);

export function readDnaDigivolution({ clause, cardPlace }: PrintedPartParams): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: joined });
  const [other] = (printed?.other ?? printed?.joined)?.filters ?? [];
  const [pair] = printed?.pair?.filters ?? [];
  const [first] = printed?.into?.filters ?? [];
  const [second] = printed?.alternative?.filters ?? [];
  const found = first && second ? { or: [first, second] } : first;
  const into = printed?.self ? { isSelfRef: true } : found;
  const stated = other ?? pair;
  const material: Filter | undefined = stated && isNameOnlyFilter(stated) ? { ...stated, kind: ["Digimon"] } : stated;
  const isNamed = found !== undefined && isNameOnlyFilter(found);
  const results = second ? [first, second] : [first];
  const isDigimon =
    printed?.self || results.every((result) => isNameOnlyFilter(result ?? {}) || result?.kind?.join() === "Digimon");
  const isPlaced = !printed?.self || cardPlace === CardPlace.TRASH.value;
  if (!into || !material || !isDigimon || !isPlaced || material.kind?.join() !== "Digimon") {
    return readLooseDnaDigivolution(clause);
  }
  if (clause.values.length > 0 && clause.values[0] !== (pair ? 2 : 1)) {
    return undefined;
  }
  return {
    kind: "DnaDigivolve",
    materials: pair
      ? { filter: { ...material, controller: "mine" }, count: 2 }
      : [
          { filter: { isSelfRef: true }, count: 1, zone: "battleArea" },
          { filter: { ...material, controller: "mine", excludeSelf: true }, count: 1, zone: "battleArea" },
        ],
    into: {
      ...into,
      controllerDefault: "mine",
      zone: printed?.self ? "trash" : "hand",
      ...(!isNamed && !printed?.self && { hasDnaDigivolutionRequirement: true }),
    },
    payCost: true,
    optional: true,
  };
}
