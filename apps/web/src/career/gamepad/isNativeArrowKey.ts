import { getPadSelector } from "@/career/gamepad/getPadSelector";
import { PadRole } from "@/career/gamepad/PadRole";
import { isArenaNativeInputTarget } from "@/game/input/isArenaNativeInputTarget";

const nativeSelector = `textarea, select, input[type="range"], input[type="number"], [role="listbox"], [role="menu"], [role="combobox"], ${getPadSelector(PadRole.SKIP.value)}`;

export function isNativeArrowKey({ target, key }: KeyboardEvent): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (isArenaNativeInputTarget(target) || target.isContentEditable || target.closest(nativeSelector)) {
    return true;
  }
  const isText = target instanceof HTMLInputElement && !["radio", "checkbox", "button"].includes(target.type);
  return isText && (key === "ArrowLeft" || key === "ArrowRight");
}
