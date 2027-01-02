import { launchPiece } from "@/career/result/launchPiece";
import { motionPreference } from "@/design/motion/motionPreference";

const MAXIMUM_PIECES = 5;

type Params = { from: string; to: string; amount?: number };

export function prepareFlight({ from, to, amount = 1 }: Params): () => void {
  const icon = document.querySelector<HTMLImageElement>(from);
  const start = icon?.getBoundingClientRect();
  return () => {
    const home = document.querySelector(to);
    if (!icon || !start?.width || !home?.getBoundingClientRect().width || motionPreference.isReduced()) {
      return;
    }
    for (let index = 0; index < Math.min(MAXIMUM_PIECES, amount); index += 1) {
      launchPiece({ icon, from: start, home, index });
    }
  };
}
