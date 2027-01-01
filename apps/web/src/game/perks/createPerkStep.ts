import type { Dispatch, SetStateAction } from "react";
import type { AnimationQueue, AnimationStep } from "@/game/animationQueue";
import { CueTrack } from "@/game/match/enums";
import type { PresentationGate } from "@/game/match/presentationGate";
import type { PerkCue } from "@/game/perks/PerkCue";
import { TIMINGS } from "@/game/timings";

const TICK_MS = 16;

type Params = PerkCue & {
  gate: PresentationGate | undefined;
  queue: Pick<AnimationQueue, "hasPendingStep">;
  setPerkCue: Dispatch<SetStateAction<PerkCue | undefined>>;
};

export function createPerkStep({ key, event, gate, queue, setPerkCue }: Params): AnimationStep {
  const length = event.kind === "perkTaken" ? TIMINGS.perkFlash : TIMINGS.anomalyScene;
  return {
    id: `perk-${key}`,
    track: CueTrack.CenterStage,
    mode: "live",
    skippable: false,
    onDiscard: gate?.release,
    async run(context) {
      const listeners = new AbortController();
      try {
        do {
          await context.wait(TICK_MS);
        } while (!context.cancelled && queue.hasPendingStep(({ track }) => track?.startsWith("securityDeal") === true));
        if (context.cancelled) {
          return;
        }
        setPerkCue({ key, event });
        const pressed = new Promise<unknown>((finish) => {
          window.addEventListener("pointerdown", finish, listeners);
          window.addEventListener("keydown", finish, listeners);
        });
        await Promise.race([context.wait(length), pressed]);
      } finally {
        listeners.abort();
        setPerkCue(undefined);
        gate?.release();
      }
    },
  };
}
