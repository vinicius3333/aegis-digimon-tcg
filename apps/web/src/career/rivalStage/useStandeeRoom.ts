import type { RefObject } from "react";
import { useTrailStageSize } from "@/career/journey/trail/useTrailStageSize";

const MINIMUM_STANDEE_ROOM = 120;

type Params = { stage: RefObject<HTMLElement | null>; headroom?: number };

export function useStandeeRoom({ stage, headroom = 0 }: Params): boolean {
  return useTrailStageSize(stage).height >= MINIMUM_STANDEE_ROOM + headroom;
}
