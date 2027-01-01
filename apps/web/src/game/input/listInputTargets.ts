import { isInputTargetUsable } from "@/game/input/isInputTargetUsable";

const targetSelector = 'button, [role="button"], [href], input, select, textarea, summary, [tabindex="0"]';

export function listInputTargets(scope: HTMLElement): HTMLElement[] {
  return Array.from(scope.querySelectorAll<HTMLElement>(targetSelector)).filter((element) => {
    if (!isInputTargetUsable(element)) {
      return false;
    }
    const outer = element.parentElement?.closest('[role="button"]');
    return !outer || !scope.contains(outer);
  });
}
