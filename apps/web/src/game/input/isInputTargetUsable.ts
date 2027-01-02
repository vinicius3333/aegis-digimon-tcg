import { isInputTargetVisible } from "@/game/input/isInputTargetVisible";

export function isInputTargetUsable(element: HTMLElement): boolean {
  return (
    element.isConnected &&
    element.tabIndex >= 0 &&
    !element.matches(":disabled") &&
    !element.closest('[aria-disabled="true"]') &&
    isInputTargetVisible(element)
  );
}
