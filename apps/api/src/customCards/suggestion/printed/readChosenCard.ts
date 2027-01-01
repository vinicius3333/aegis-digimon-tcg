import type { SelectBindAction } from "@aegis/shared/effects/ir/actions/combat";
import { ComparedCard } from "#api/customCards/suggestion/printed/ComparedCard";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const choice =
  /^(?:(?<optional>you may )?choose (?<cards># .+)|your opponent chooses (?<rivals># of their \{cards\}))$/;

export function readChosenCard(clause: FoldedClause): SelectBindAction | undefined {
  const { optional, cards, rivals } = matchFoldedClause({ clause, pattern: choice }) ?? {};
  const target = readPrintedTarget({ clause: cards ?? rivals });
  return target?.count === 1
    ? {
        kind: "SelectBind",
        target: { ...target, bindAs: ComparedCard.CHOSEN.value },
        ...(rivals && { chooser: "opponent" }),
        ...(optional && { optional: true, abortOnDecline: true }),
      }
    : undefined;
}
