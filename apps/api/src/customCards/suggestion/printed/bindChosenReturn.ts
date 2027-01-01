import type { Action } from "@aegis/shared/effects/ir/actions/action";

type Params = { action: Action | undefined; bindResultAs: string };

export function bindChosenReturn({ action, bindResultAs }: Params): Action | undefined {
  if (action?.kind === "Return") {
    return action.target.filter.zone === "trash" && !action.bindResultAs ? { ...action, bindResultAs } : undefined;
  }
  if (action?.kind !== "Modal" || action.choose !== 1) {
    return undefined;
  }
  const options = action.options.map(([only, ...others]) =>
    others.length === 0 && only?.kind === "Return" ? bindChosenReturn({ action: only, bindResultAs }) : undefined,
  );
  const known = options.filter((option) => option !== undefined);
  return known.length === options.length ? { ...action, options: known.map((option) => [option]) } : undefined;
}
