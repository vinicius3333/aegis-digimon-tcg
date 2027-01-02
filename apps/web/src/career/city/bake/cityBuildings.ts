import { buildArenaParts } from "@/career/city/bake/buildings/buildArenaParts";
import { buildDeckHouseParts } from "@/career/city/bake/buildings/buildDeckHouseParts";
import { buildHomeParts } from "@/career/city/bake/buildings/buildHomeParts";
import { buildLaboratoryParts } from "@/career/city/bake/buildings/buildLaboratoryParts";
import { buildMissionBoardParts } from "@/career/city/bake/buildings/buildMissionBoardParts";
import { HomeDesign } from "@/career/city/bake/buildings/HomeDesign";
import { CityLotId } from "@/career/city/places/CityLotId";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { mistyPalette } from "@/career/journey/trail/bake/scenery/mistyTrees/mistyPalette";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

const { toy, signal, matrix } = digitalPalette;

export const cityBuildings: Readonly<Record<string, () => SplatPart[]>> = {
  [CityLotId.MISSIONS.value]: buildMissionBoardParts,
  [CityLotId.ARENA.value]: buildArenaParts,
  [CityLotId.LAB.value]: buildLaboratoryParts,
  [CityLotId.STARTERS.value]: buildDeckHouseParts,
  [CityLotId.NATIVE_FOREST.value]: () => buildHomeParts({ design: HomeDesign.HUT.value, tone: toy[3], deep: 0x2f8a49 }),
  [CityLotId.DRILL_TUNNEL.value]: () => buildHomeParts({ design: HomeDesign.BLOCKS.value, tone: 0 }),
  [CityLotId.GREAT_CANYON.value]: () =>
    buildHomeParts({ design: HomeDesign.HUT.value, tone: signal.amber, deep: 0xd98a1c }),
  [CityLotId.MISTY_TREES.value]: () => buildHomeParts({ design: HomeDesign.EGG.value, tone: mistyPalette.violet[2] }),
  [CityLotId.FACTORIAL_TOWN.value]: () =>
    buildHomeParts({ design: HomeDesign.MONITOR.value, tone: matrix[2], deep: 0x1f9d57 }),
  [CityLotId.FREEZELAND.value]: () => buildHomeParts({ design: HomeDesign.EGG.value, tone: signal.blue }),
  [CityLotId.GEAR_SAVANNA.value]: () => buildHomeParts({ design: HomeDesign.BLOCKS.value, tone: 2 }),
  [CityLotId.MOUNT_INFINITY.value]: () =>
    buildHomeParts({ design: HomeDesign.MONITOR.value, tone: 0x5b2d8c, deep: 0x4c2378 }),
};
