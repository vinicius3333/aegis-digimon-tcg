import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readPrintedDuration } from "#api/customCards/suggestion/printed/readPrintedDuration";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { repeatTarget } from "#api/customCards/suggestion/printed/repeatTarget";

const { duration: lasting, target: affected } = printedPatterns;
const target = `(?<target>${affected})`;
const duration = `(?<duration>${lasting})`;
const foe = "(?:your opponent's|their)";
const unpeeled = new RegExp(`^<de-digivolve> effects (?:don't|can't) affect ${target} ${duration}$`);
const held = new RegExp(
  `^${foe} effects can't return ${target} to hands? or decks? or affect (?:it|them) with <de-digivolve> effects ${duration}$`,
);
const unreduced = new RegExp(
  `^${target} can't have (?:its|their) dp reduced or be affected by ${foe} <de-digivolve> effects ${duration}$`,
);

export function readPeelGuard({ clause, subject }: PrintedPartParams): Action[] | undefined {
  const printed = [unpeeled, held, unreduced].map((pattern) => matchFoldedClause({ clause, pattern }));
  const [peel, move] = printed;
  const match = printed.find((candidate) => candidate !== undefined);
  const guarded = readPrintedTarget({ clause: match?.target, subject });
  const lasts = match && readPrintedDuration({ clause: match.duration });
  if (!guarded || !lasts || guarded.count === "all") {
    return undefined;
  }
  if (peel) {
    return [{ kind: "Restrict", target: guarded, restriction: "cantBeDeDigivolved", duration: lasts }];
  }
  const shared = { byOpponentEffectsOnly: true, duration: lasts };
  return move
    ? [
        { kind: "Restrict", target: guarded, restriction: "beReturned", ...shared },
        { kind: "Restrict", target: repeatTarget(guarded), restriction: "cantBeDeDigivolved", ...shared },
      ]
    : [
        {
          kind: "GrantStatic",
          target: guarded,
          grant: { kind: "Protection", protections: ["dpReduction", "deDigivolve"], from: "opponent" },
          duration: lasts,
        },
      ];
}
