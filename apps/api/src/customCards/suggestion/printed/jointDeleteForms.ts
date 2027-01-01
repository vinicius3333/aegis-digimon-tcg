import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const bareLevel = /^# of (?:your opponent's|their) (?<level>level #)$/;

export const jointDeleteForms: readonly PrintedForm<Action>[] = [
  [
    /^your opponent (?:deletes (?<deleted># of their \{cards\})|(?:chooses|selects) (?<chosen># of their \{cards\}) and deletes (?:it|them|that digimon|those digimon))$/,
    ({ deleted, chosen }) => {
      const target = readPrintedTarget({ clause: deleted ?? chosen });
      return target && { kind: "Delete", target: { ...target, chooser: "opponent" } };
    },
  ],
  [
    new RegExp(`^delete ${printedPatterns.jointTargets}$`),
    ({ first, second, last }) => {
      const kind = last?.filters[0]?.kind;
      const parts = [first, second, last].filter((part) => part !== undefined);
      const targets = parts.map((clause) => readJointTarget({ clause, kind })).filter((target) => target?.count === 1);
      const [target, ...additional] = targets.filter((known) => known !== undefined);
      return target && targets.length === parts.length
        ? { kind: "Delete", target, additionalSimultaneousTargets: additional }
        : undefined;
    },
  ],
  [
    /^delete (?<chosen># of (?:your opponent's|their) \{cards\}) and (?<every>all of (?:your opponent's|their) \{cards\})$/,
    ({ chosen, every }) => {
      const [target, other] = [chosen, every].map((clause) => readPrintedTarget({ clause }));
      return target && other && { kind: "Delete", target, additionalSimultaneousTargets: [other] };
    },
  ],
  [
    /^delete (?<count>#) (?:each )?of (?:your opponent's|their) (?:(?<level>level #)|(?<cards>\{cards\}))(?<others>(?:,\{cards\})*,? ?and \{cards\})$/,
    ({ count, level, cards, others }) => {
      const levels = getPrintedCount(level);
      const first = levels === undefined ? cards?.filters[0] : { kind: ["Digimon" as const], levels: [levels] };
      const chosen = [first, ...(others?.filters ?? [])];
      const targets = chosen.map((filter): Target | undefined =>
        filter?.kind && isFieldFilter(filter) ? { filter: { ...filter, controller: "opponent" }, count: 1 } : undefined,
      );
      const [target, ...additional] = targets.filter((known) => known !== undefined);
      return getPrintedCount(count) === 1 && target && additional.length === chosen.length - 1
        ? { kind: "Delete", target, additionalSimultaneousTargets: additional }
        : undefined;
    },
  ],
];

type JointParams = { clause: FoldedClause; kind: Filter["kind"] };

function readJointTarget({ clause, kind }: JointParams): Target | undefined {
  const bare = matchFoldedClause({ clause, pattern: bareLevel })?.level;
  if (!bare) {
    return clause.text.startsWith("#") && !clause.text.startsWith("# of") ? undefined : readPrintedTarget({ clause });
  }
  return kind && clause.values[0] === 1
    ? { filter: { kind, levels: bare.values.map(Number), controller: "opponent" }, count: 1 }
    : undefined;
}
