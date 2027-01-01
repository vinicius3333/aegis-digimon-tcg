import type { RestrictAction } from "@aegis/shared/effects/ir/actions/restrictions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

type Unaffected = Pick<RestrictAction, "restriction" | "byOpponentEffectsOnly" | "fromSourceKind">;

const foe = "(?:your opponent's|their)";
const unaffected = new RegExp(
  `^(?:isn't|aren't) affected by (?:(?<peel><de-digivolve> effects)|${foe} (?:(?<source>\\{cards\\})(?:'s?)? )?effects|(?:the effects (?:of )?)?${foe} (?<card>\\{cards\\}))$`,
);
const sourceKinds: ReadonlySet<string> = new Set(["Digimon", "Tamer", "Option"]);

export function readUnaffectedChange(change: FoldedClause): Unaffected | undefined {
  const printed = matchFoldedClause({ clause: change, pattern: unaffected });
  if (!printed) {
    return undefined;
  }
  if (printed.peel) {
    return { restriction: "cantBeDeDigivolved" };
  }
  const source = printed.source ?? printed.card;
  if (!source) {
    return { restriction: "beAffected", byOpponentEffectsOnly: true };
  }
  const { kind = [], ...others } = source.filters[0] ?? {};
  return kind.length > 0 && kind.every((name) => sourceKinds.has(name)) && Object.keys(others).length === 0
    ? {
        restriction: "beAffected",
        fromSourceKind: kind as RestrictAction["fromSourceKind"],
        byOpponentEffectsOnly: true,
      }
    : undefined;
}
