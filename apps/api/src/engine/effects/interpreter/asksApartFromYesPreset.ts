import type { Action } from "@aegis/shared/effects/ir/actions/action";

export function asksApartFromYesPreset(action: Action): boolean {
  if (action.kind === "Modal") {
    return action.options.some((option) =>
      option.some((nested) => (nested.kind === "Battle" && nested.optional === true) || asksApartFromYesPreset(nested)),
    );
  }
  return (
    (action.kind === "EndAttack" || action.kind === "DnaDigivolve" || action.kind === "ReactivateEffect") &&
    action.optional === true
  );
}
