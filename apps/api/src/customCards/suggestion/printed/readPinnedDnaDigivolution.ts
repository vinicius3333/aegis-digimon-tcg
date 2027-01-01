import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

type Params = { clause: FoldedClause; subject: Target | undefined };

const pinned = "(?:# of them|that digimon)";
const joined = new RegExp(
  `^(?<pinned>${pinned}) and (?:(?:any|(?<count>#)) of your (?<other>(?:other )?\\{cards\\})|(?<loose>an?|#) (?<card>\\{cards\\}|card) from hand) may dna digivolve into (?:an? |# )?(?<into>\\{cards\\}) from hand$`,
);
const anyDigimon = '["Digimon"]';

export function readPinnedDnaDigivolution({ clause, subject }: Params): Action[] | undefined {
  const printed = subject?.sourceRef === "triggerSubject" ? matchFoldedClause({ clause, pattern: joined }) : undefined;
  const [into] = printed?.into?.filters ?? [];
  const [other] = printed?.other?.filters ?? [];
  const [card] = printed?.card?.filters ?? [];
  const counts = [printed?.pinned, printed?.count, printed?.loose].flatMap((part) => part?.values ?? []);
  const isNamed = into !== undefined && isNameOnlyFilter(into);
  const isDigimon = isNamed || JSON.stringify(into?.kind) === anyDigimon;
  const { kind: otherKind, excludeSelf, ...otherLook } = other ?? {};
  const isStatedOther = excludeSelf || printed?.other?.text.startsWith("other ");
  const isOther = isStatedOther && JSON.stringify(otherKind) === anyDigimon && Object.keys(otherLook).length === 0;
  const isOwn = !printed?.other || isOther;
  const isCard = !card?.kind || JSON.stringify(card.kind) === anyDigimon;
  if (!printed || !into || !isDigimon || !isOwn || !isCard || counts.some((count) => count !== 1)) {
    return undefined;
  }
  const isLoose = printed.loose !== undefined;
  return [
    {
      kind: "DnaDigivolve",
      materials: {
        filter: { controller: "mine", kind: ["Digimon"] },
        count: isLoose ? 1 : 2,
        includeRef: "triggerSubject",
      },
      ...(isLoose && {
        looseMaterials: {
          filter: { ...card, zone: "hand", controller: "mine", kind: ["Digimon"] },
          count: 1,
          from: ["hand"],
        },
      }),
      into: {
        ...into,
        controllerDefault: "mine",
        zone: "hand",
        ...(!isNamed && { hasDnaDigivolutionRequirement: true }),
      },
      payCost: true,
      optional: true,
    } as Action,
  ];
}
