import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { findKeyword } from "#api/customCards/suggestion/printed/findKeyword";
import { getColor } from "#api/customCards/suggestion/printed/getColor";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getSelfLook } from "#api/customCards/suggestion/printed/getSelfLook";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { readCardLook } from "#api/customCards/suggestion/printed/readCardLook";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readSelfLook } from "#api/customCards/suggestion/printed/readSelfLook";

const colors = "red|blue|yellow|green|black|purple|white";

const forms: readonly PrintedForm<Condition>[] = [
  [
    /^(?:(?<count>#) |an? )?(?<cards>\{cards\}) (?:is|are) (?:placed )?in (?:your|the) battle area$/,
    ({ count, cards }) => {
      const least = getPrintedCount(count);
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter) && (!count || least !== undefined)
        ? { kind: "youHave", filter: { ...filter, controller: "mine" }, ...(least && { count: least }) }
        : undefined;
    },
  ],
  [
    /^an? (?<cards>\{cards\}) is$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter) ? { kind: "anyHas", filter } : undefined;
    },
  ],
  [
    /^you (?<none>don't )?have another (?<cards>\{cards\})$/,
    ({ none, cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter)
        ? { kind: none ? "youHaveNone" : "youHave", filter: { ...filter, excludeSelf: true, controller: "mine" } }
        : undefined;
    },
  ],
  [
    /^all (?:of )?your (?<cards>\{cards\}) are (?<state>suspended|unsuspended)$/,
    ({ cards, state }) => {
      const { kind, ...facts } = cards?.filters[0] ?? {};
      return kind && Object.keys(facts).length === 0
        ? { kind: "allYoursMatchFilter", filter: { kind, suspended: state?.text === "suspended" } }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^(?:you have|(?<opponent>your opponent has)) an? (?<cards>\\{cards\\}) that(?:'s| is) (?<color>${colors}) or has (?<look>.+)$`,
    ),
    ({ opponent, cards, color, look }) => {
      const { kind, ...facts } = cards?.filters[0] ?? {};
      const nameOrTrait = readCardLook(look);
      if (!kind || !color || !nameOrTrait || Object.keys(facts).length > 0) {
        return undefined;
      }
      const filter = { kind, or: [{ colors: [getColor(color.text)] }, { nameOrTrait }] };
      return opponent
        ? { kind: "opponentHas", filter: { ...filter, controller: "opponent" } }
        : { kind: "youHave", filter: { ...filter, controller: "mine" } };
    },
  ],
  [
    /^your opponent has no (?<cards>\{cards\}) with (?:equal or higher|higher or equal) dp$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter) && !filter.dp
        ? {
            kind: "opponentHasNone",
            filter: { ...filter, controller: "opponent", dp: { op: "gte", relativeToSource: true } },
          }
        : undefined;
    },
  ],
  [
    new RegExp(`^this digimon is (?<color>${colors})$`),
    ({ color }) => color && { kind: "youHave", filter: { isSelfRef: true, colors: [getColor(color.text)] } },
  ],
  [
    /^this digimon has (?<count>#) or more (?:(?<dp>dp)|colors)$/,
    ({ count, dp }) => {
      const value = getPrintedCount(count);
      if (value === undefined) {
        return undefined;
      }
      return dp ? { kind: "selfDpAtLeast", value } : { kind: "selfColorCount", op: "gte", value };
    },
  ],
  [
    /^this (?:digimon|tamer) has (?<count>#) link cards?$/,
    ({ count }) => {
      const value = getPrintedCount(count);
      return value === undefined
        ? undefined
        : {
            kind: "allOf",
            conditions: [
              { kind: "selfLinkCountAtLeast", value },
              { kind: "not", condition: { kind: "selfLinkCountAtLeast", value: value + 1 } },
            ],
          };
    },
  ],
  [
    /^this digimon has (?:a digivolution card|digivolution cards)$/,
    () => ({ kind: "selfDigivolutionCountAtLeast", value: 1 }),
  ],
  [
    /^(?:this digimon|it) has (?<look>\[\*\].*? in its name) ?\(other than (?<excluded>\{cards\}) ?\)$/,
    ({ look, excluded }) => {
      const named = readSelfLook(look);
      const [filter] = excluded?.filters ?? [];
      return named && filter && isNameOnlyFilter(filter)
        ? {
            kind: "allOf",
            conditions: [
              named,
              {
                kind: "not",
                condition: { kind: "selfHasName", names: (filter.nameOrTrait ?? []).flatMap(({ tokens }) => tokens) },
              },
            ],
          }
        : undefined;
    },
  ],
  [
    /^(?:this digimon|it) has (?<look>\[\*\][^()]*? in (?:one|any) of its traits) ?\(other than (?<excluded>\{cards\}) ?\)(?:,? ?or (?<other>.+))?$/,
    ({ look, excluded, other }) => {
      const traits = readSelfLook(look);
      const [filter] = excluded?.filters ?? [];
      const another = readSelfLook(other);
      if (!traits || !filter || !isNameOnlyFilter(filter) || (other && !another)) {
        return undefined;
      }
      const tokens = (filter.nameOrTrait ?? []).flatMap((reference) => reference.tokens);
      const spared: Condition = {
        kind: "allOf",
        conditions: [traits, { kind: "not", condition: getSelfLook({ tokens, match: "trait" }) }],
      };
      return another ? { kind: "anyOf", conditions: [spared, another] } : spared;
    },
  ],
  [
    /^(?:this digimon|it) has <(?<keyword>[a-z -]+)>(?<text> in its text)?$/,
    ({ keyword: printed, text }) => {
      const keyword = findKeyword(printed?.text);
      const token = printed?.text.replace(/(?<![a-z])[a-z]/g, (letter) => letter.toUpperCase());
      if (!keyword || !token) {
        return undefined;
      }
      return text ? getSelfLook({ tokens: [token], match: "text" }) : { kind: "selfHasKeyword", keyword };
    },
  ],
  [
    /^you have no (?<cards>\{cards\}) other than (?<count>#) (?<spared>\{cards\})$/,
    ({ cards, count, spared }) => {
      const value = getPrintedCount(count);
      const [filter] = spared?.filters ?? [];
      const isNarrower = filter && isFieldFilter(filter) && filter.kind?.join() === "Digimon";
      return value && isNarrower && JSON.stringify(cards?.filters) === '[{"kind":["Digimon"]}]'
        ? {
            kind: "allOf",
            conditions: [
              { kind: "youHave", filter: { ...filter, controller: "mine" }, ...(value > 1 && { count: value }) },
              { kind: "permanentCount", seat: "mine", op: "lte", value, filter: { kind: ["Digimon"] } },
            ],
          }
        : undefined;
    },
  ],
  [
    /^this digimon's digivolution cards include (?:an? )?(?<first>\{cards\})(?: or (?:an? )?(?<second>\{cards\}))?$/,
    ({ first, second }) => {
      const [filter] = first?.filters ?? [];
      const [other] = second?.filters ?? [];
      return filter && { kind: "selfDigivolutionStackMatchesFilter", filter: other ? { or: [filter, other] } : filter };
    },
  ],
  [
    /^(?:a (?:digimon )?card with )?(?<look>\[\*\].*? in its name) or (?<held>\{cards\}) is in (?:this digimon's|its) digivolution cards$/,
    ({ look, held }) => {
      const nameOrTrait = readCardLook(look);
      const [filter] = held?.filters ?? [];
      return nameOrTrait && filter && isNameOnlyFilter(filter)
        ? {
            kind: "selfDigivolutionStackMatchesFilter",
            filter: { nameOrTrait: [...nameOrTrait, ...(filter.nameOrTrait ?? [])] },
          }
        : undefined;
    },
  ],
];

export function readBoardCondition(clause: FoldedClause): Condition | undefined {
  return readFirstMatch({ clause, forms });
}
