import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";

const foe = "(?:your opponent's|their)";
const lasting = `(?<lasting> ${printedPatterns.duration})?`;
const target = String.raw`(?:this digimon|this (?:suspended |unsuspended )?\{cards\}|it|them|#(?: of)? your \{cards\}|(?:all|any) of your \{cards\}|your \{cards\})`;
const piles = "to (?:the )?hands? or (?:the )?decks?";
const peeledLimit = "have its stacked cards trashed";
const unstackedLimit = "have its stacked cards returned to hands or decks";
const forbidden: readonly (readonly [pattern: string, limit: string])[] = [
  ["delete (?<deleted>TARGET)", "be deleted"],
  [`return (?<returned>TARGET) ${piles}`, "be returned to hands or decks"],
  ["reduce (?:(?<reduced>TARGET)'s|its|their) dp|reduce the dp of (?<lowered>TARGET)", "have its dp reduced"],
  ["trash (?:any of )?(?:(?<peeled>TARGET)'s|its|their) stacked cards|trash (?<rest>them)", peeledLimit],
  [`return (?:(?<unstacked>TARGET)'s|its|their) stacked cards ${piles}`, unstackedLimit],
];
const listed = forbidden.map(([pattern, limit]) => ({
  pattern: new RegExp(`^(?:${pattern.replaceAll("TARGET", target)})$`),
  limit,
}));
const guard = new RegExp(`^${foe} effects can't (?<limits>.+?)${lasting}$`);
const immunity = new RegExp(
  `^(?<source>${foe} (?:\\{cards\\} |<de-digivolve> )?effects) (?:don't|can't) affect (?<target>${target}|this digimon with .+?)${lasting}$`,
);
const separator = /(?:,or |,| or )(?=delete |return |reduce |trash )/;

export function restateEffectGuard(clause: FoldedClause): FoldedClause | undefined {
  const immune = matchFoldedClause({ clause, pattern: immunity });
  if (immune?.source && immune.target) {
    const source = immune.source.text.replace(/^.+ (?=<)/, "");
    return joinClauses([
      restateTarget(immune.target),
      { ...immune.source, text: ` ${isPlural(immune.target) ? "aren't" : "isn't"} affected by ${source}` },
      immune.lasting,
    ]);
  }
  const printed = matchFoldedClause({ clause, pattern: guard });
  const items = printed?.limits?.text.split(separator).map((text) => readItem({ text, limits: printed.limits }));
  const known = items?.filter((item) => item !== undefined) ?? [];
  const [first, ...others] = known;
  if (
    !first?.guarded ||
    known.length !== items?.length ||
    others.some(({ guarded }) => guarded && !/^(?:it|them)$/.test(guarded.text))
  ) {
    return undefined;
  }
  const limits = known
    .map(({ limit, guarded }, index) => {
      const isPeeledPile = index > 0 && known[index - 1]?.limit === peeledLimit && guarded?.text === "them";
      return `can't ${isPeeledPile ? unstackedLimit : limit} by your opponent's effects`;
    })
    .join(" and ");
  return joinClauses([restateTarget(first.guarded), { text: ` ${limits}`, values: [], filters: [] }, printed?.lasting]);
}

type Item = { limit: string; guarded: FoldedClause | undefined };

function readItem({ text, limits }: { text: string; limits: FoldedClause | undefined }): Item | undefined {
  for (const { pattern, limit } of listed) {
    const printed = matchFoldedClause({
      clause: { text, values: limits?.values ?? [], filters: limits?.filters ?? [] },
      pattern,
    });
    if (printed) {
      const { all: _, ...guarded } = printed;
      return { limit, guarded: Object.values(guarded).find((named) => named !== undefined) };
    }
  }
  return undefined;
}

function isPlural({ text }: FoldedClause): boolean {
  return !/^(?:this |it$|# )/.test(text);
}

function restateTarget(target: FoldedClause): FoldedClause {
  return { ...target, text: target.text.replace(/^them$/, "they").replace(/^(?:any of )?your /, "all of your ") };
}

function joinClauses(parts: readonly (FoldedClause | undefined)[]): FoldedClause {
  const known = parts.filter((part) => part !== undefined);
  return {
    text: known.map(({ text }) => text).join(""),
    values: known.flatMap(({ values }) => values),
    filters: known.flatMap(({ filters }) => filters),
  };
}
