import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";

const deletion = "dp(?:-based)? deletion effects?";
const forms: readonly PrintedForm<Action>[] = [
  [
    new RegExp(
      `^add (?<amount>#) to (?:this (?:digimon|(?<trait>\\[\\*\\]) trait (?:digimon|\\{cards\\}))|your (?<cards>\\{cards\\}))'s ${deletion}(?:'s?)? maximums?$`,
    ),
    ({ amount, trait, cards }) => {
      const value = getPrintedCount(amount);
      const [filter] = cards?.filters ?? [];
      if (value === undefined || (cards && (!filter || !isFieldFilter(filter)))) {
        return undefined;
      }
      const limit = { kind: "DeletionMaxDpModifier", amount: value, duration: "permanent" } as const;
      if (filter) {
        return { ...limit, scope: "owner", filter: { ...filter, controller: "mine" } };
      }
      const tokens = trait?.values.map(String);
      return {
        ...limit,
        scope: "self",
        ...(tokens && { condition: { kind: "selfHasTrait", filter: { nameOrTrait: [{ tokens, match: "trait" }] } } }),
      };
    },
  ],
  [
    new RegExp(
      `^add (?<amount>#) to the maximum dp (?:of|you can choose with) (?:(?<self>this digimon's )|your )?${deletion}$`,
    ),
    ({ amount, self }) => {
      const value = getPrintedCount(amount);
      return value === undefined
        ? undefined
        : { kind: "DeletionMaxDpModifier", amount: value, scope: self ? "self" : "owner", duration: "permanent" };
    },
  ],
];

export function readDeletionLimit(clause: FoldedClause): Action | undefined {
  return readFirstMatch({ clause, forms });
}
