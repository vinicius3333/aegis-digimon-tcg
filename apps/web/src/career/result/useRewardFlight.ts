import { useEffect, type RefObject } from "react";
import { launchPiece } from "@/career/result/launchPiece";
import { resultTimeline } from "@/career/result/resultTimeline";
import { motionPreference } from "@/design/motion/motionPreference";

const MAXIMUM_PIECES = 5;

const homes = {
  bits: '.career-wallet [src$="bits.webp"]',
  data: '.career-wallet [src$="data.webp"]',
  booster: ".career-result__commands .career-pack-covers img",
};

type Params = { list: RefObject<HTMLElement | null> };

export function useRewardFlight({ list }: Params): void {
  const isReduced = motionPreference.useReduced();

  useEffect(() => {
    if (isReduced) {
      return undefined;
    }
    const pieces: HTMLElement[] = [];
    const timer = window.setTimeout(() => {
      for (const chip of list.current?.querySelectorAll<HTMLElement>("[data-reward]") ?? []) {
        const home = document.querySelector(homes[chip.dataset.reward as keyof typeof homes]);
        const icon = chip.querySelector("img");
        if (home && icon && home.getClientRects().length > 0) {
          const amount = Math.min(MAXIMUM_PIECES, Number(chip.dataset.amount));
          pieces.push(...Array.from({ length: amount }, (_, index) => launchPiece({ icon, home, index })));
        }
      }
    }, resultTimeline.flight);
    return () => {
      window.clearTimeout(timer);
      for (const piece of pieces) {
        piece.remove();
      }
    };
  }, [isReduced, list]);
}
