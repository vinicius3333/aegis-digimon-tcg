import type { SelectBindAction } from "@aegis/shared/effects/ir/actions/combat";
import { ComparedCard } from "#api/customCards/suggestion/printed/ComparedCard";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const choice = /^(?<optional>you may )?choose (?<cards># .+)$/;

export function readChosenCard(clause: FoldedClause): SelectBindAction | undefined {
  const { optional, cards } = matchFoldedClause({ clause, pattern: choice }) ?? {};
  const target = readPrintedTarget({ clause: cards });
  return target?.count === 1
    ? {
        kind: "SelectBind",
        target: { ...target, bindAs: ComparedCard.CHOSEN.value },
        ...(optional && { optional: true, abortOnDecline: true }),
      }
    : undefined;
}
