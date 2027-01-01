import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const bindAs = "battlers";
const battler: Target = { filter: {}, count: 1, fromSelectionRef: bindAs };
const arranged =
  /^(?<choice>you may )?have (?<target># (?:of (?:your|your opponent's|their) )?(?:other )?\{cards\}) battle(?: each other)?$/;

export function readArrangedBattle(clause: FoldedClause): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: arranged });
  const target = readPrintedTarget({ clause: printed?.target });
  return target?.count === 2 && target.filter.kind?.join() === "Digimon"
    ? [
        {
          kind: "SelectBind",
          target: { ...target, bindAs },
          ...(printed?.choice && { optional: true, abortOnDecline: true }),
        },
        { kind: "Battle", attacker: battler, defender: battler },
      ]
    : undefined;
}
