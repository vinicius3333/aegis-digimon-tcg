import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readGrantedChanges } from "#api/customCards/suggestion/printed/readGrantedChanges";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";
import { repeatTarget } from "#api/customCards/suggestion/printed/repeatTarget";

const charge =
  /^(?<target>this digimon|it|# of your \{cards\}) (?<choice>may )?(?<gain>gains? <[^<>]+>(?:(?:,and | and |, )<[^<>]+>)*)(?: for the turn)?(?:,| ) ?and attacks?(?<player> a player)?(?<doomed> and delete it at the end of that attack)?$/;

export function readKeywordCharge({ clause, subject }: PrintedPartParams): Action[] | undefined {
  if (clause.text === "<blitz>") {
    return [{ kind: "GainKeyword", target: selfTarget, keyword: { keyword: "Blitz" }, duration: "forTheTurn" }];
  }
  const { target, choice, gain, player, doomed } = matchFoldedClause({ clause, pattern: charge }) ?? {};
  const grant = target &&
    gain && {
      text: `${target.text} ${gain.text} for the turn`,
      values: [...target.values, ...gain.values],
      filters: target.filters,
    };
  const granted = grant && readGrantedChanges({ clause: grant, subject });
  const [first] = granted ?? [];
  if (!granted || first?.kind !== "GainKeyword" || first.target?.count !== 1) {
    return undefined;
  }
  const actions: Action[] = [
    ...granted,
    {
      kind: "Attack",
      target: repeatTarget(first.target),
      withoutSuspending: false,
      mandatory: true,
      ...(player && { attackTargetScope: "player" }),
      ...(doomed && { deleteAtEndOfAttack: true }),
    },
  ];
  return choice ? [{ kind: "Modal", choose: 1, optional: true, options: [actions] }] : actions;
}
