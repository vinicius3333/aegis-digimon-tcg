import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedZones } from "#api/customCards/suggestion/printed/getPrintedZones";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const materials = String.raw`(?<field># of your \{cards\}) and (?<loose># (?:\{cards\}|card)) from (?<pool>hand|trash)`;
const joined = new RegExp(
  String.raw`^(?:${materials} may dna digivolve|you may dna digivolve ${materials.replace("field", "chosen").replace("loose", "added").replace("pool", "place")}) into (?:an? |# )?(?<into>\{cards\}) from hand$`,
);

export function readLooseDnaDigivolution(clause: FoldedClause): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: joined });
  const field = printed?.field ?? printed?.chosen;
  const loose = printed?.loose ?? printed?.added;
  const [host] = field?.filters ?? [];
  const [into] = printed?.into?.filters ?? [];
  const [material] = loose?.filters ?? [];
  const isNamed = into !== undefined && isNameOnlyFilter(into);
  const isDigimon = [host, into].every(
    (filter) => filter?.kind?.join() === "Digimon" || isNameOnlyFilter(filter ?? {}),
  );
  const isOneOfEach = [field, loose].every((part) => getPrintedCount(part) === 1);
  const isCard = !material?.kind || material.kind.join() === "Digimon";
  if (!host || !into || !isDigimon || !isOneOfEach || !isCard || (printed?.into?.values[0] ?? 1) !== 1) {
    return undefined;
  }
  const from = getPrintedZones((printed?.pool ?? printed?.place)?.text);
  return {
    kind: "DnaDigivolve",
    materials: { filter: { ...host, controller: "mine", kind: ["Digimon"], zone: "battleArea" }, count: 1 },
    looseMaterials: { filter: { ...material, controller: "mine", kind: ["Digimon"] }, count: 1, from },
    into: {
      ...into,
      controllerDefault: "mine",
      zone: "hand",
      ...(!isNamed && { hasDnaDigivolutionRequirement: true }),
    },
    payCost: true,
    optional: true,
  };
}
