import { CityLotId } from "@/career/city/places/CityLotId";
import { buildFlagParts } from "@/career/journey/trail/bake/scenery/buildFlagParts";
import { buildMushroomParts } from "@/career/journey/trail/bake/scenery/buildMushroomParts";
import { buildPineParts } from "@/career/journey/trail/bake/scenery/buildPineParts";
import { buildTrafficLightParts } from "@/career/journey/trail/bake/scenery/digital/buildTrafficLightParts";
import { buildVendingMachineParts } from "@/career/journey/trail/bake/scenery/digital/buildVendingMachineParts";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { buildGearParts } from "@/career/journey/trail/bake/scenery/gearSavanna/buildGearParts";
import { buildCactusParts } from "@/career/journey/trail/bake/scenery/greatCanyon/buildCactusParts";
import { mistyPalette } from "@/career/journey/trail/bake/scenery/mistyTrees/mistyPalette";
import { buildDataPylonParts } from "@/career/journey/trail/bake/scenery/mountInfinity/buildDataPylonParts";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatBone } from "@/career/journey/trail/splat/SplatBone";

const { toy, signal, enamel } = digitalPalette;

const props: Readonly<Record<string, () => SplatPart[]>> = {
  [CityLotId.NATIVE_FOREST.value]: () =>
    buildMushroomParts({ at: [0, 0, 0], size: 0.9, tones: [toy[0], enamel[0], 0xb83029] }),
  [CityLotId.DRILL_TUNNEL.value]: () => buildTrafficLightParts({ height: 2.5, lit: "green" }),
  [CityLotId.GREAT_CANYON.value]: () => buildCactusParts({ size: 0.72 }),
  [CityLotId.MISTY_TREES.value]: () => buildMushroomParts({ at: [0, 0, 0], size: 0.95, tones: mistyPalette.violet }),
  [CityLotId.FACTORIAL_TOWN.value]: () => buildVendingMachineParts({ color: signal.blue, shade: 0x214f9b }),
  [CityLotId.FREEZELAND.value]: () => buildPineParts({ height: 2.6, radius: 0.85, tiers: 3, phase: 1, isSnowy: true }),
  [CityLotId.GEAR_SAVANNA.value]: () =>
    buildGearParts({
      wheel: {
        radius: 0.8,
        width: 0.34,
        rim: 0.28,
        hub: 0.27,
        spokes: 5,
        spokeWidth: 0.2,
        teeth: 10,
        toothDepth: 0.16,
      },
      centre: [0, 0.8, 0],
      bone: SplatBone.STILL.value,
      spacing: 0.046,
    }),
  [CityLotId.MOUNT_INFINITY.value]: () => buildDataPylonParts({ height: 2.1 }),
};

type Params = { lotId: CityLotId };

export function buildRegionPropParts({ lotId }: Params): SplatPart[] {
  const build = props[lotId];
  return build ? [...build(), ...buildFlagParts({ at: [-0.2, 0, -1], height: 4.1, length: 1.3 })] : [];
}
