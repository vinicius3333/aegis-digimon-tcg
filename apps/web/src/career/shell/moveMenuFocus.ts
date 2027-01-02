import type { KeyboardEvent } from "react";

const steps: Partial<Record<string, number>> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

export function moveMenuFocus(event: KeyboardEvent<HTMLElement>): void {
  const step = steps[event.key];
  const isEdge = event.key === "Home" || event.key === "End";
  const isElsewhere = event.defaultPrevented || !event.currentTarget.contains(event.target as Node);
  if ((!step && !isEdge) || isElsewhere || event.target instanceof HTMLInputElement) {
    return;
  }
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled)")];
  if (items.length === 0) {
    return;
  }
  event.preventDefault();
  if (isEdge) {
    items.at(event.key === "Home" ? 0 : -1)?.focus();
    return;
  }
  const index = items.findIndex((item) => item === document.activeElement);
  const from = index < 0 && step === -1 ? 0 : index;
  items.at((from + (step ?? 0)) % items.length)?.focus();
}
