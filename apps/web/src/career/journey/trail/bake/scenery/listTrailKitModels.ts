import { acaciaShapes } from "@/career/journey/trail/bake/scenery/acaciaShapes";
import { buildAcaciaParts } from "@/career/journey/trail/bake/scenery/buildAcaciaParts";
import { buildFlagParts } from "@/career/journey/trail/bake/scenery/buildFlagParts";
import { buildLampPostParts } from "@/career/journey/trail/bake/scenery/buildLampPostParts";
import { buildMarkerParts } from "@/career/journey/trail/bake/scenery/buildMarkerParts";
import { buildPedestalParts } from "@/career/journey/trail/bake/scenery/buildPedestalParts";
import { buildPineParts } from "@/career/journey/trail/bake/scenery/buildPineParts";
import { pineShapes } from "@/career/journey/trail/bake/scenery/pineShapes";
import type { SplatLamp, SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatModel } from "@/career/journey/trail/splat/SplatModel";
import { trailLampShape } from "@/career/journey/trail/trailLampShape";

type KitModel = { name: SplatModel; parts: readonly SplatPart[]; lamps?: readonly SplatLamp[] };

export function listTrailKitModels(): KitModel[] {
  return [
    { name: SplatModel.PEDESTAL.value, parts: buildPedestalParts() },
    {
      name: SplatModel.LAMP_POST.value,
      parts: buildLampPostParts(),
      lamps: [{ position: [-trailLampShape.armReach, trailLampShape.postHeight - 0.7, 0], reach: 3 }],
    },
    {
      name: SplatModel.FLAG.value,
      parts: buildFlagParts({ at: [0, 0, 0], height: 2.7, length: 1.25, isTinted: true }),
    },
    { name: SplatModel.MARKER.value, parts: buildMarkerParts() },
    ...Object.entries(acaciaShapes).map(([name, shape]) => ({
      name: name as SplatModel,
      parts: buildAcaciaParts(shape),
    })),
    ...Object.entries(pineShapes).map(([name, shape]) => ({ name: name as SplatModel, parts: buildPineParts(shape) })),
  ];
}
