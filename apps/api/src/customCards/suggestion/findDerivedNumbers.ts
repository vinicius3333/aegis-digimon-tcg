import type { ScriptLeaf } from "#api/customCards/suggestion/ScriptLeaf";

type Params = { clause: string; rules: readonly ScriptLeaf[] };

const raisedMaximum = /\badd (\d{1,2}) to the play cost maximum\b/gi;

export function findDerivedNumbers({ clause, rules }: Params): number[] {
  const listNumbers = (name: string) =>
    rules.flatMap(({ key, value }) => (key === name && typeof value === "number" ? value : []));
  const budgets = listNumbers("totalPlayCostBudget");
  const raises = [...clause.matchAll(raisedMaximum)]
    .map(([, amount]) => Number(amount))
    .filter((amount) => budgets.some((budget) => budgets.includes(budget + amount)));
  return [...listNumbers("maxSecurity").map((limit) => limit + 1), ...raises];
}
