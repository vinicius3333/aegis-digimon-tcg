import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

export const sceneryFloor: SplatPart = {
  shape: createSdfBox({ centre: [0, -0.5, 0], half: [4, 0.5, 4] }),
  paint: 0,
  isGhost: true,
};
