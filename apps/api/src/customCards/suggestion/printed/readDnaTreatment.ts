import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { ClauseValue } from "#api/customCards/suggestion/ClauseTemplate";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const forms: readonly PrintedForm<Action[]>[] = [
  [
    /^this digimon is also treated as (?<alias>\{cards\}) for (?<into>\{cards\})'s dna digivolution$/,
    ({ alias, into }) => {
      const { levels, ...named } = alias?.filters[0] ?? {};
      const names = readNames(named);
      const treated = levels?.length === 1 ? treatAsLevel({ level: levels[0], into }) : undefined;
      return names && treated && [{ kind: "GrantStatic", target: selfTarget, grant: "name", tokens: names }, treated];
    },
  ],
  [
    /^(?<into>\{cards\}) from hand can treat this digimon as level (?<level>#) for dna digivolution$/,
    ({ level, into }) => {
      const treated = treatAsLevel({ level: level?.values[0], into });
      return treated && [treated];
    },
  ],
];

export function readDnaTreatment(clause: FoldedClause): Action[] | undefined {
  return readFirstMatch({ clause, forms });
}

type TreatmentParams = { level: ClauseValue | undefined; into: FoldedClause | undefined };

function treatAsLevel({ level, into }: TreatmentParams): Action | undefined {
  const intoNames = readNames(into?.filters[0]);
  return typeof level === "number" && intoNames
    ? {
        kind: "GrantStatic",
        target: selfTarget,
        grant: { kind: "TreatAsLevel", level, context: "DNADigivolution", intoNames },
        tokens: [],
      }
    : undefined;
}

function readNames(filter: Filter | undefined): string[] | undefined {
  const { nameOrTrait = [], ...others } = filter ?? {};
  const [named] = nameOrTrait;
  return nameOrTrait.length === 1 && named?.match === "nameExact" && Object.keys(others).length === 0
    ? named.tokens
    : undefined;
}
