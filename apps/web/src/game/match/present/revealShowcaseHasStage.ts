import type { RevealOnStage } from "../types";

export function revealShowcaseHasStage(revealOnStage: RevealOnStage | null): boolean {
  return revealOnStage === null || revealOnStage.docked === true || revealOnStage.exited === true;
}
