import { createPlacePoint } from "@/career/journey/trail/bake/scenery/createPlacePoint";
import { buildShopStallParts } from "@/career/journey/trail/bake/scenery/digital/buildShopStallParts";
import { buildVendingMachineParts } from "@/career/journey/trail/bake/scenery/digital/buildVendingMachineParts";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { buildElderHouseParts } from "@/career/journey/trail/bake/scenery/nativeForest/buildElderHouseParts";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { at: TrailVector };

export function buildCityShopParts({ at }: Params): SplatPart[] {
  const toWorld = createPlacePoint({ at, turn: 0 });
  return [
    ...placeSplatParts({ parts: buildElderHouseParts(), turn: 0, at }),
    ...placeSplatParts({ parts: buildShopStallParts(), turn: 0.12, at: toWorld([-3.4, 0, 3.4]) }),
    ...placeSplatParts({
      parts: buildVendingMachineParts({ color: digitalPalette.signal.red, shade: 0xa92c40 }),
      turn: -0.1,
      at: toWorld([4.5, 0, 1]),
    }),
  ];
}
