import { getPadSelector } from "@/career/gamepad/getPadSelector";
import { PadRole } from "@/career/gamepad/PadRole";
import { isInputTargetUsable } from "@/game/input/isInputTargetUsable";

const detailsSelector = getPadSelector(PadRole.DETAILS.value);

type Params = { target: HTMLElement; scope: HTMLElement };

export function findPadDetails({ target, scope }: Params): HTMLElement | undefined {
  if (target.matches(detailsSelector)) {
    return target;
  }
  for (let area: HTMLElement | null = target; area && area !== scope; area = area.parentElement) {
    const found = Array.from(area.querySelectorAll<HTMLElement>(detailsSelector)).filter(isInputTargetUsable);
    if (found.length > 0) {
      return found.length === 1 ? found[0] : undefined;
    }
  }
  return undefined;
}
