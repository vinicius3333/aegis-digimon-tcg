import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getColor } from "#api/customCards/suggestion/printed/getColor";
import { getSelfLook } from "#api/customCards/suggestion/printed/getSelfLook";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readPrintedCondition } from "#api/customCards/suggestion/printed/readPrintedCondition";
import { readSelfLook } from "#api/customCards/suggestion/printed/readSelfLook";

const colors = "red|blue|yellow|green|black|purple|white";
const change =
  "(?<change>(?:(?:may|gets?|gains?|can't|can|isn't|is|doesn't|and (?:any|#) of your (?:other )?\\{cards\\} may dna digivolve) .+|(?:un)?suspends))";
const described = new RegExp(`^this digimon (?:with(?<lacking>out)?|(?=linked )) ?(?<look>.+?) ${change}$`);
const held = /^(?:(?<linked>linked with (?:an? )?)|an? )(?<cards>\{cards\})(?<under> in its digivolution cards)?$/;
const traited = new RegExp(`^this (?<names>${printedPatterns.names}) trait \\{cards\\} ${change}$`);
const stated = new RegExp(
  `^this (?:(?<state>suspended|unsuspended) |(?<color>${colors}) |(?<listed>${printedPatterns.names}), ?)?(?<cards>\\{cards\\}) ${change}$`,
);

export function splitDescribedSelf(clause: FoldedClause): { condition: Condition; rest: FoldedClause } | undefined {
  const printed = [described, traited, stated]
    .map((pattern) => matchFoldedClause({ clause, pattern }))
    .find((groups) => groups !== undefined);
  const condition = printed && readDescription(printed);
  return condition && printed.change
    ? { condition, rest: { ...printed.change, text: `this digimon ${printed.change.text}` } }
    : undefined;
}

type Groups = Record<string, FoldedClause | undefined>;

function readDescription({ look, lacking, names, state, color, listed, cards }: Groups): Condition | undefined {
  if (look) {
    const condition =
      readSelfLook(look) ??
      readHeldCards(look) ??
      readPrintedCondition({ ...look, text: `this digimon has ${look.text}` });
    return condition && lacking ? { kind: "not", condition } : condition;
  }
  if (names) {
    return getSelfLook({ tokens: names.values.map(String), match: "trait" });
  }
  const { kind, nameOrTrait, ...others } = cards?.filters[0] ?? {};
  if (kind?.join() !== "Digimon" || Object.keys(others).length > 0 || (!state && !color && !nameOrTrait)) {
    return undefined;
  }
  const [first, ...rest] = nameOrTrait ?? [];
  if (listed && (first?.match !== "trait" || rest.length > 0)) {
    return undefined;
  }
  const references =
    listed && first ? [{ ...first, tokens: [...listed.values.map(String), ...first.tokens] }] : nameOrTrait;
  const looks = (references ?? []).map(getSelfLook);
  const named: Condition[] = looks.length > 1 ? [{ kind: "anyOf", conditions: looks }] : looks;
  const colored: Condition[] = color
    ? [{ kind: "youHave", filter: { isSelfRef: true, colors: [getColor(color.text)] } }]
    : [];
  const conditions: Condition[] = [
    ...(state ? [{ kind: state.text === "suspended" ? "selfIsSuspended" : "selfUnsuspended" } as const] : []),
    ...colored,
    ...named,
  ];
  const [single] = conditions;
  return conditions.length > 1 ? { kind: "allOf", conditions } : single;
}

function readHeldCards(look: FoldedClause): Condition | undefined {
  const { linked, cards, under } = matchFoldedClause({ clause: look, pattern: held }) ?? {};
  const [filter] = cards?.filters ?? [];
  if (!filter || (linked !== undefined) === (under !== undefined)) {
    return undefined;
  }
  return { kind: linked ? "selfLinkedMatchesFilter" : "selfDigivolutionStackMatchesFilter", filter };
}
