import { findPadElement } from "@/career/gamepad/findPadElement";
import { getPadSelector } from "@/career/gamepad/getPadSelector";
import { isPadChoice } from "@/career/gamepad/isPadChoice";
import { PadRole } from "@/career/gamepad/PadRole";
import { isInputTargetVisible } from "@/game/input/isInputTargetVisible";
import { listInputTargets } from "@/game/input/listInputTargets";

const tabsSelector = `${getPadSelector(PadRole.TABS.value)}, [role="tablist"]`;

type Params = { scope: HTMLElement; delta: -1 | 1 };

export function findPadStep({ scope, delta }: Params): HTMLElement | undefined {
  const step = findPadElement({ scope, role: delta < 0 ? PadRole.PREVIOUS.value : PadRole.NEXT.value });
  if (step) {
    return step;
  }
  const group = Array.from(scope.querySelectorAll<HTMLElement>(tabsSelector)).find(isInputTargetVisible);
  if (!group) {
    return undefined;
  }
  const tabs = listInputTargets(group);
  const index = tabs.findIndex(isPadChoice);
  return index < 0 ? undefined : tabs[index + delta];
}
