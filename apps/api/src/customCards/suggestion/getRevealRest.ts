import type { RevealAddAction } from "@aegis/shared/effects/ir/actions/reveal";

export function getRevealRest(end: string | undefined): RevealAddAction["rest"] {
  if (end === undefined) {
    return "trash";
  }
  return end === "top" ? "deckTop" : "deckBottom";
}
