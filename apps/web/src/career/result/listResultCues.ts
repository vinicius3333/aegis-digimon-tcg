import { PadPulse } from "@/career/gamepad/PadPulse";
import { resultTimeline } from "@/career/result/resultTimeline";
import type { ResultCue } from "@/career/result/ResultCue";

const PACK_LIMIT = 4;
const TICKS = 6;

type Params = {
  won: boolean;
  bits: number;
  data: number;
  packKinds: number;
  goalMet: boolean;
  hasMissionPrize: boolean;
};

export function listResultCues({ won, bits, data, packKinds, goalMet, hasMissionPrize }: Params): ResultCue[] {
  const cues: ResultCue[] = [
    won
      ? { at: resultTimeline.banner, kind: "win", pulse: PadPulse.VICTORY.value }
      : { at: resultTimeline.banner, kind: "lose" },
  ];
  if (won) {
    cues.push({ at: resultTimeline.rival, kind: "impact" });
  }
  if (bits > 0) {
    cues.push({ at: resultTimeline.bits, kind: "memory", details: { steps: TICKS } });
  }
  if (data > 0) {
    cues.push({ at: resultTimeline.data, kind: "memory", details: { steps: TICKS } });
  }
  for (let index = 0; index < Math.min(packKinds, PACK_LIMIT); index += 1) {
    cues.push({ at: resultTimeline.packs + index * resultTimeline.packGap, kind: "draw" });
  }
  if (goalMet) {
    cues.push({ at: resultTimeline.goal, kind: "success" });
  }
  if (hasMissionPrize) {
    cues.push({ at: resultTimeline.missions, kind: "confirm", pulse: PadPulse.REWARD.value });
  }
  return cues;
}
