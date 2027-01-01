import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";

const printedKeys: ReadonlySet<string> = new Set(["kind", "colors", "levels", "levelComparison", "nameOrTrait"]);

type Params = { loser: Filter | undefined; isSelf: boolean };

export function readBattleLoser({ loser, isSelf }: Params): Condition[] | undefined {
  if (loser?.kind?.join() !== "Digimon") {
    return undefined;
  }
  const described = Object.keys(loser).filter((key) => key !== "kind");
  if (described.length === 0) {
    return [];
  }
  const { levelComparison } = loser;
  if (described.join() === "levelComparison" && levelComparison?.op === "gte" && levelComparison.value !== undefined) {
    return [{ kind: "triggerDeletedLevelAtLeast", value: levelComparison.value }];
  }
  return isSelf && described.every((key) => printedKeys.has(key))
    ? [{ kind: "triggerDeletedMatchesFilter", filter: loser }]
    : undefined;
}
