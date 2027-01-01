import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { ComparedCard } from "#api/customCards/suggestion/printed/ComparedCard";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const wholeStack = 99;
const rival = String.raw`# of (?:your opponent's|their) \{cards\}`;
const battle = new RegExp(
  `^(?<choice>you may )?(?:return all (?:of the )?digivolution cards of (?<stripped>${rival}) to the bottom of (?:the|their) deck and have this digimon battle (?:it|that digimon)|have this digimon battle (?<target>${rival}))(?<counted>,comparing the number of digivolution cards)?$`,
);

export function readStackBattle(clause: FoldedClause): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: battle });
  const target = readPrintedTarget({ clause: printed?.stripped ?? printed?.target });
  if (!printed || target?.count !== 1) {
    return undefined;
  }
  const comparison = printed.counted && { comparison: "digivolutionCards" as const };
  if (printed.target) {
    return [{ kind: "Battle", attacker: selfTarget, target, ...comparison, ...(printed.choice && { optional: true }) }];
  }
  const chosen = { filter: {}, count: 1, fromSelectionRef: ComparedCard.CHOSEN.value };
  return [
    {
      kind: "SelectBind",
      target: { ...target, bindAs: ComparedCard.CHOSEN.value },
      ...(printed.choice && { optional: true, abortOnDecline: true }),
    },
    { kind: "ReturnTopDigivolutionCards", target: chosen, cardsPerTarget: wholeStack, position: "bottom" },
    { kind: "Battle", attacker: selfTarget, target: chosen, ...comparison },
  ];
}
