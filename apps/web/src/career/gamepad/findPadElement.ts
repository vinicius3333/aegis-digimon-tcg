import { getPadSelector } from "@/career/gamepad/getPadSelector";
import type { PadRole } from "@/career/gamepad/PadRole";
import { isInputTargetUsable } from "@/game/input/isInputTargetUsable";

type Params = { scope: HTMLElement; role: PadRole };

export function findPadElement({ scope, role }: Params): HTMLElement | undefined {
  return Array.from(scope.querySelectorAll<HTMLElement>(getPadSelector(role)))
    .filter(isInputTargetUsable)
    .at(-1);
}
