import { CareerCardCost } from "@aegis/shared/career/CareerCardCost";
import { useEffect } from "react";
import type { OpeningStep } from "@/career/boosters/OpeningStep";
import { PadPulse } from "@/career/gamepad/PadPulse";
import { vibrateCareerPad } from "@/career/gamepad/vibrateCareerPad";
import { playSound } from "@/design/sound";
import { PackOpeningPhase } from "@/packOpening/PackOpeningPhase";
import type { StageLight } from "@/packOpening/scene/StageLight";

const SPECIAL_LEVEL = 6;
const PRISMATIC_LEVEL = 7;

type Params = { step: OpeningStep; rarity: string | undefined; light: StageLight | undefined };

export function useOpeningSounds({ step, rarity, light }: Params): void {
  const { phase, current, revealed } = step;
  const isSpecial = light !== undefined;
  const isPrismatic = light?.isPrismatic;

  useEffect(() => {
    switch (phase) {
      case PackOpeningPhase.CHARGING.value:
        playSound("move");
        break;
      case PackOpeningPhase.BURST.value:
        playSound("shuffle");
        vibrateCareerPad(PadPulse.TEAR.value);
        break;
      case PackOpeningPhase.SUMMARY.value:
        playSound("group");
        break;
      case PackOpeningPhase.REVEALING.value:
        if (isSpecial) {
          playSound("digivolve", { targetLevel: isPrismatic ? PRISMATIC_LEVEL : SPECIAL_LEVEL });
        } else {
          playSound(rarity === CareerCardCost.RARE.value ? "reveal" : "draw");
        }
        break;
    }
  }, [phase, current, revealed, rarity, isSpecial, isPrismatic]);
}
