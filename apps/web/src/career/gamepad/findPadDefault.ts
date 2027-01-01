import { getPadSelector } from "@/career/gamepad/getPadSelector";
import { isPadMain } from "@/career/gamepad/isPadMain";
import { PadRole } from "@/career/gamepad/PadRole";

const startSelector = getPadSelector(PadRole.START.value);
const frameSelector = `header, nav, ${getPadSelector(PadRole.TABS.value)}`;

export function findPadDefault(targets: readonly HTMLElement[]): HTMLElement | undefined {
  const inner = targets.filter((target) => !target.closest(frameSelector));
  return (
    targets.find((target) => target.closest(startSelector)) ??
    inner.find((target) => target.matches('input[type="radio"]:checked')) ??
    inner.filter(isPadMain).at(-1) ??
    inner.find((target) => target.matches('[aria-current]:not([aria-current="false"]), [aria-selected="true"]')) ??
    inner[0] ??
    targets[0]
  );
}
