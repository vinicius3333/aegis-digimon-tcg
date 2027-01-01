import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";

const chosen = /^delete the chosen (?<cards>\{cards\})$/;
const plainKinds: ReadonlySet<string> = new Set(['{"kind":["Digimon"]}', '{"kind":["Tamer"]}']);

export function readChosenDeletion({ clause, subject }: PrintedPartParams): Action[] | undefined {
  const { cards } = matchFoldedClause({ clause, pattern: chosen }) ?? {};
  const isPlain = plainKinds.has(JSON.stringify(cards?.filters[0]));
  return isPlain && subject?.fromSelectionRef && subject.count === 1
    ? [{ kind: "Delete", target: subject }]
    : undefined;
}
