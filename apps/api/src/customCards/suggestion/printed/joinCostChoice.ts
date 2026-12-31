import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Cost } from "@aegis/shared/effects/ir/predicates/costs";
import { costMarks } from "#api/customCards/suggestion/printed/costMarks";

type Params = { lead: readonly Action[]; actions: Action[] };

const printedCost = /"(?:cost|costOptions|effectTextPart)":/;

export function joinCostChoice({ lead, actions }: Params): Action | undefined {
  if (printedCost.test(JSON.stringify(actions))) {
    return undefined;
  }
  const marked = lead.map(({ cost }, position) => ({ ...(cost as Cost), raw: costMarks.choices[position] }));
  const [paid, ...others] = actions;
  if (paid?.kind === "Prevent" && others.length === 0) {
    return { ...paid, costOptions: marked, optional: true, abortOnDecline: true };
  }
  const isPlain = others.length === 0 && !paid?.optional;
  return {
    kind: "Modal",
    choose: 1,
    labels: [...costMarks.choices],
    options: marked.map((cost) => [
      (isPlain ? { ...paid, cost } : { kind: "CostGatedBlock", cost, actions, abortOnDecline: true }) as Action,
    ]),
    optional: true,
    abortOnDecline: true,
  };
}
