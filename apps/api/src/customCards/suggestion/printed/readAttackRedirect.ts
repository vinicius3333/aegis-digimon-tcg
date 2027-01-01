import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { ComparedCard } from "#api/customCards/suggestion/printed/ComparedCard";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const redirect = new RegExp(
  `^(?:(?<choice>you may )|(?<rival>your opponent may ))?(?:change|switch) the (?:attack target|target of (?:the |that )?attack) to (?:another of (?<other>(?:your opponent's|your) \\{cards\\})|(?<played>the played \\{cards\\})|(?<target>${printedPatterns.target}))(?<player> or the player)?$`,
);

export function readAttackRedirect({ clause, subject }: PrintedPartParams): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: redirect });
  const { other, target, player, choice, rival } = printed ?? {};
  const chosen = other ? { ...other, text: `# of ${other.text}`, values: [1, ...other.values] } : target;
  const isPlayed = printed?.played && subject?.filter.boundRef === ComparedCard.PLAYED.value;
  const redirected = isPlayed ? subject : readPrintedTarget({ clause: chosen, subject });
  return redirected?.count === 1
    ? {
        kind: "RedirectAttack",
        target: redirected,
        ...(player && { includePlayer: true }),
        ...(rival && { chooser: "opponent" }),
        ...((choice ?? rival) && { optional: true }),
      }
    : undefined;
}
