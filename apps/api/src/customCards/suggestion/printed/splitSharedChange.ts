import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const owned = "(?:your opponent's|their|your)";
const change = "(?<change>(?:gets?|gains?|can't|isn't|aren't|(?:is|are) unblockable) ?.*)";
const shared = [
  new RegExp(
    `^(?<first>(?:#|all) of ${owned} \\{cards\\}) and (?<second>(?:#|all) of ${owned} (?:\\{cards\\}|security digimon)) ${change}$`,
  ),
  new RegExp(`^(?<first>all of (?<owner>${owned}) \\{cards\\}) and (?<security>security digimon) ${change}$`),
  new RegExp(`^(?<self>this digimon) and (?<second>all(?: of ${owned})? \\{cards\\}) ${change}$`),
  new RegExp(`^(?<first>this digimon) and (?<second># of your \\{cards\\}) ${change}$`),
];

export function splitSharedChange(clause: FoldedClause): FoldedClause[] | undefined {
  const printed = shared
    .map((pattern) => matchFoldedClause({ clause, pattern }))
    .find((groups) => groups !== undefined);
  const { first, self, owner, security, change: rest } = printed ?? {};
  const second = security && owner ? { ...security, text: `all of ${owner.text} ${security.text}` } : printed?.second;
  const others =
    self && second
      ? { ...second, filters: second.filters.map((filter) => ({ ...filter, excludeSelf: true })) }
      : second;
  const targets = [first ?? self, others].filter((target) => target !== undefined);
  return rest && targets.length === 2
    ? targets.map((target) => ({
        text: `${target.text} ${rest.text}`,
        values: [...target.values, ...rest.values],
        filters: [...target.filters, ...rest.filters],
      }))
    : undefined;
}
