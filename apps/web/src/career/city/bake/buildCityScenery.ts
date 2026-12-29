import { buildCityShopParts } from "@/career/city/bake/buildCityShopParts";
import { cityBones } from "@/career/city/bake/cityBones";
import { cityPlaza } from "@/career/city/bake/cityPlaza";
import { getCityHeight } from "@/career/city/bake/getCityHeight";
import type { CityPoint } from "@/career/city/places/CityLot";
import { cityLots } from "@/career/city/places/cityLots";
import type { RegionScenery } from "@/career/journey/trail/bake/region/RegionPlan";
import { regionPlans } from "@/career/journey/trail/bake/region/regionPlans";
import { buildScrubParts } from "@/career/journey/trail/bake/scenery/buildScrubParts";
import { buildDataCubeParts } from "@/career/journey/trail/bake/scenery/digital/buildDataCubeParts";
import { buildDigiEggParts } from "@/career/journey/trail/bake/scenery/digital/buildDigiEggParts";
import { buildPhoneBoothParts } from "@/career/journey/trail/bake/scenery/digital/buildPhoneBoothParts";
import { buildSignpostParts } from "@/career/journey/trail/bake/scenery/digital/buildSignpostParts";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { EggPattern } from "@/career/journey/trail/bake/scenery/digital/EggPattern";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { SplatPlacement } from "@/career/journey/trail/splat/SplatCloud";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { SplatModel } from "@/career/journey/trail/splat/SplatModel";
import { SplatMotionKind } from "@/career/journey/trail/splat/SplatMotion";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const TREES = 50;
const TREE_GAP = 3.2;
const TREE_MODELS = [SplatModel.PINE_TALL.value, SplatModel.PINE_WIDE.value, SplatModel.PINE_YOUNG.value];
const CLEARING: readonly CityPoint[] = [
  [13.4, -0.4],
  [14.3, -2.2],
  [13.9, 1.6],
  [13.8, -3.4],
];
const FAR_TREES: readonly CityPoint[] = [
  [-10.5, 21],
  [13.5, 23.5],
  [9.2, 30.5],
  [-14.8, 29],
  [-8.4, 38],
  [12.6, 40],
  [-43, -30],
  [-47.5, -36.5],
  [-42.5, -43],
  [-49, -49],
  [42.5, -33],
  [48, -39],
  [43.5, -47],
  [50, -52],
];
const CUBES: readonly (readonly [...CityPoint, height: number, size: number])[] = [
  [-2.2, -9.6, 1.7, 0.62],
  [1.8, -9, 1.2, 0.5],
];
const EGGS = [
  { point: [-2.9, 6], pattern: EggPattern.BANDS.value, mark: digitalPalette.signal.green },
  { point: [-3.9, 6.6], pattern: EggPattern.SPOTS.value, mark: digitalPalette.toy[0] },
] as const;

type Params = { random: () => number };

function getSpot([x, z]: CityPoint): TrailVector {
  return [x, getCityHeight({ x, z }), z];
}

function plantCityTrees(random: () => number): SplatPlacement[] {
  const placements: SplatPlacement[] = [];
  for (let attempt = 0; attempt < TREES * 30 && placements.length < TREES; attempt += 1) {
    const x = (random() - 0.5) * 70;
    const z = 4 - random() * 57;
    const isOutside = Math.abs(x) > 14.4 || z < -33.5;
    if (isOutside && placements.every(({ position }) => Math.hypot(position[0] - x, position[2] - z) > TREE_GAP)) {
      const [, y] = getSpot([x, z]);
      placements.push({
        model: TREE_MODELS[Math.floor(random() * TREE_MODELS.length)]!,
        position: [x, y - 0.05, z],
        scale: 0.85 + random() * 0.4,
      });
    }
  }
  return placements;
}

function plantFarTrees(): SplatPlacement[] {
  return FAR_TREES.map((point, index) => {
    const [x, y, z] = getSpot(point);
    return {
      model: TREE_MODELS[index % TREE_MODELS.length]!,
      position: [x, y - 0.05, z],
      scale: 0.9 + (index % 4) * 0.1,
    };
  });
}

function buildTufts(random: () => number): SplatPart[] {
  const scattered = Array.from({ length: 60 }, (): CityPoint => [(random() - 0.5) * 30, 10 - random() * 42]).filter(
    ([x, z]) =>
      Math.abs(x) > 3 &&
      cityLots.every(({ plot }) => x < plot.low[0] || x > plot.high[0] || z < plot.low[1] || z > plot.high[1]),
  );
  return [...scattered, ...CLEARING].flatMap((point) =>
    buildScrubParts({
      at: getSpot(point),
      size: 0.32 + random() * 0.22,
      stems: 7,
      tones: regionPlans["native-forest"]!.look.ground.tuft,
      thickness: 0.036,
      random,
    }),
  );
}

export function buildCityScenery({ random }: Params): RegionScenery {
  const { x, z } = cityPlaza;
  return {
    placements: [...plantCityTrees(random), ...plantFarTrees()],
    parts: [
      ...buildCityShopParts({ at: getSpot(cityLots[0]!.building) }),
      ...buildTufts(random),
      {
        shape: createSdfCylinder({ base: [x, -0.1, z], height: 0.42, radius: 1.35, rounding: 0.06 }),
        paint: ({ position: [atX, y, atZ], normal }) => {
          const turn = (Math.atan2(atX - x, atZ - z) / Math.PI) * 6;
          const isTrace = normal[1] < 0.6 ? y > 0.1 && y < 0.2 : Math.abs(turn - Math.round(turn)) < 0.09;
          return isTrace ? digitalPalette.data[0] : digitalPalette.dark[2];
        },
        spacing: 0.05,
      },
      ...buildDigiEggParts({
        at: [x, 0.3, z],
        height: 1.75,
        pattern: EggPattern.ZIGZAG.value,
        mark: digitalPalette.signal.amber,
        isCradled: true,
      }),
      ...EGGS.flatMap(({ point, pattern, mark }) =>
        buildDigiEggParts({ at: getSpot(point), height: 0.95, pattern, mark, isCradled: true }),
      ),
      ...CUBES.flatMap(([atX, atZ, height, size], index) =>
        buildDataCubeParts({
          at: [atX, height, atZ],
          size,
          turn: 0.5 + index,
          tones: digitalPalette.data,
          bone: cityBones.data,
        }),
      ),
      ...placeSplatParts({ parts: buildPhoneBoothParts({}), turn: 0.2, at: getSpot([-4.9, -20.8]) }),
      ...placeSplatParts({
        parts: buildSignpostParts({
          height: 2.3,
          boards: [
            { level: 1.9, turn: 0.25, length: 1.2 },
            { level: 1.35, turn: 2.8, length: 1.1 },
          ],
        }),
        turn: 0,
        at: getSpot([-2, 7.6]),
      }),
    ],
    lamps: [
      { position: [0, 1.5, -15.2], reach: 5.6 },
      { position: [-2.3, 1.4, -16.4], reach: 3.6 },
      { position: [2.3, 1.4, -16.4], reach: 3.6 },
      { position: [-3.2, 1.4, -13.2], reach: 4.2 },
    ],
    motes: [
      {
        kind: SplatKind.WANDER.value,
        count: 46,
        low: [-13, 1, -30],
        high: [13, 4.4, 6],
        color: 0xfff08a,
        size: 0.1,
        amount: 1,
      },
    ],
    motions: [
      {
        kind: SplatMotionKind.SLIDE.value,
        bone: cityBones.data,
        along: [0, 1, 0],
        keys: [
          { at: 0, value: -0.16 },
          { at: 3, value: 0.2 },
          { at: 6, value: -0.16 },
        ],
      },
    ],
  };
}
