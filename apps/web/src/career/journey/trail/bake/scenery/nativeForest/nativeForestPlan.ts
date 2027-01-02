import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { getPathReach } from "@/career/journey/trail/bake/region/getPathReach";
import { pickRegionSpots } from "@/career/journey/trail/bake/region/pickRegionSpots";
import { plantTrees } from "@/career/journey/trail/bake/region/plantTrees";
import type { RegionPlan, RegionPoint } from "@/career/journey/trail/bake/region/RegionPlan";
import { buildBoulderParts } from "@/career/journey/trail/bake/scenery/buildBoulderParts";
import { createPlacePoint } from "@/career/journey/trail/bake/scenery/createPlacePoint";
import { buildBrokenGroundParts } from "@/career/journey/trail/bake/scenery/digital/buildBrokenGroundParts";
import { buildDataCubeParts } from "@/career/journey/trail/bake/scenery/digital/buildDataCubeParts";
import { buildDigiEggParts } from "@/career/journey/trail/bake/scenery/digital/buildDigiEggParts";
import { buildMeatParts } from "@/career/journey/trail/bake/scenery/digital/buildMeatParts";
import { buildOuthouseParts } from "@/career/journey/trail/bake/scenery/digital/buildOuthouseParts";
import { buildPhoneBoothParts } from "@/career/journey/trail/bake/scenery/digital/buildPhoneBoothParts";
import { buildRoadSignParts } from "@/career/journey/trail/bake/scenery/digital/buildRoadSignParts";
import { buildToyBlockParts } from "@/career/journey/trail/bake/scenery/digital/buildToyBlockParts";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { EggPattern } from "@/career/journey/trail/bake/scenery/digital/EggPattern";
import { getDataColumn } from "@/career/journey/trail/bake/scenery/digital/getDataColumn";
import { SignFace } from "@/career/journey/trail/bake/scenery/digital/SignFace";
import { buildElderHouseParts } from "@/career/journey/trail/bake/scenery/nativeForest/buildElderHouseParts";
import { buildPlankBridgeParts } from "@/career/journey/trail/bake/scenery/nativeForest/buildPlankBridgeParts";
import { nativeForestBones } from "@/career/journey/trail/bake/scenery/nativeForest/nativeForestBones";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { getTrailPoint } from "@/career/journey/trail/getTrailPoint";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { SplatModel } from "@/career/journey/trail/splat/SplatModel";
import { SplatMotionKind } from "@/career/journey/trail/splat/SplatMotion";

const HOUSE = { point: [11.6, 13.6], turn: -0.36 } as const;
const BRIDGE = { point: [0, 6.6], turn: -0.39 } as const;
const STREAM: readonly RegionPoint[] = [
  [-26, 3],
  [-12, 4.1],
  [-5.4, 4],
  [-2.2, 4.9],
  [0, 6.6],
  [2.3, 8.5],
  [6.4, 9.3],
  [14, 8.9],
  [26, 10],
];
const STREAM_HALF_WIDTH = 0.85;
const FIELD = { x: -11, along: 12.4, halfWidth: 2.7, halfDepth: 1.9 } as const;
const TOYS: readonly (readonly [...RegionPoint, size: number, turn: number])[] = [
  [7.8, 6.4, 1.35, 0.3],
  [9.3, 6.9, 1.1, -0.35],
  [-6.5, 16.6, 1.2, 0.5],
];
const BOULDERS: readonly (readonly [...RegionPoint, size: number])[] = [
  [-6.6, 4.6, 0.9],
  [7.4, 2.4, 1],
  [14.8, 10.6, 1.1],
  [-6.4, 16.4, 0.8],
];
export const nativeForestPlan: RegionPlan = {
  look: {
    ground: {
      base: [0x5c9f45, 0x549640],
      speck: 0x74b350,
      edge: 0x3f7a38,
      path: [0xf3c98f, 0xecbd80],
      pathEdge: 0xb98a52,
      tuft: [0x6cae4b, 0x4c8c3c, 0x86c25a],
    },
    rock: {
      top: [0x9aa39c, 0x8f9992],
      rim: 0xb0b8ae,
      side: [0x6f7a78, 0x687270, 0x59625f],
      deep: 0x454d4c,
      bands: [],
    },
  },
  pebbles: 30,
  clearings: [
    { from: HOUSE.point, to: HOUSE.point, radius: 3, lift: 0.3 },
    { from: [-12.4, FIELD.along], to: [-9.6, FIELD.along], radius: 1.9, lift: 0.1 },
    { from: [7.8, 6.4], to: [13, 6.2], radius: 0.8, lift: 0 },
    ...STREAM.slice(1).map((to, index) => ({ from: STREAM[index]!, to, radius: 0.7, lift: -0.26 })),
  ],
  paintGround: ({ x, along }) => {
    const reach = getPathReach({ path: STREAM, x, along }) / STREAM_HALF_WIDTH;
    if (reach < 1) {
      const ripple = getSplatNoise({ x: x * 0.8 + along * 0.5, y: 5, z: along * 2.2 });
      return reach > 0.84 || ripple > 0.8 ? 0xc7f0f4 : ripple > 0.5 ? 0x4aa9d8 : 0x3f9bd0;
    }
    const isField = Math.abs(x - FIELD.x) < FIELD.halfWidth && Math.abs(along - FIELD.along) < FIELD.halfDepth;
    if (isField) {
      return Math.abs(along * 1.05 - Math.round(along * 1.05)) < 0.2 ? 0x6d4128 : 0x8a5733;
    }
    return undefined;
  },
  buildTerrain: () => [],
  buildScenery: (site) => {
    const { drop, getSpot, paintRock, random, origin } = site;
    const house = { at: getSpot(HOUSE.point), turn: HOUSE.turn };
    const [bridgeX, , bridgeZ] = getSpot(BRIDGE.point);
    const bridgeLevel = getTrailPoint({ distance: BRIDGE.point[1] + origin }).y;
    const isOpen = ([x, along]: RegionPoint) =>
      Math.hypot(x - HOUSE.point[0], along - HOUSE.point[1]) > 5.6 &&
      Math.hypot(x - FIELD.x, along - FIELD.along) > 4.4 &&
      Math.hypot(x + 7.6, along - 8) > 2.6 &&
      getPathReach({ path: STREAM, x, along }) > 2.2 &&
      !(x > 4 && x < 17 && along > -3 && along < 13) &&
      !(x < -5 && x > -15 && along > 17);
    const meats = [-1.8, 0, 1.8].flatMap((x) =>
      [-0.95, 0.95].map((along) => [FIELD.x + x, FIELD.along + along] as const),
    );
    const [cubeX, cubeY, cubeZ] = getSpot([13.4, 6.2]);
    const flowers = pickRegionSpots({
      site,
      count: 24,
      halfWidth: 14,
      trailRoom: 2,
      isAllowed: ([x, along]) =>
        getPathReach({ path: STREAM, x, along }) > 1.4 && Math.hypot(x - FIELD.x, along - FIELD.along) > 3.4,
    }).flatMap(([x, along]) =>
      [0, 1, 2].map((step) => {
        const [atX, y, z] = getSpot([x + Math.cos(step * 2.3) * 0.3, along + Math.sin(step * 2.3) * 0.3]);
        return createSdfSphere({ centre: [atX, y + 0.13, z], radius: 0.065 });
      }),
    );
    return {
      placements: plantTrees({
        site,
        models: [SplatModel.PINE_TALL.value, SplatModel.PINE_WIDE.value, SplatModel.PINE_YOUNG.value],
        count: 74,
        apart: 2.9,
        isAllowed: isOpen,
      }),
      parts: [
        ...placeSplatParts({ parts: buildElderHouseParts(), ...house }),
        ...placeSplatParts({
          parts: buildPlankBridgeParts(),
          turn: BRIDGE.turn,
          at: [bridgeX, bridgeLevel, bridgeZ],
        }),
        ...meats.flatMap((point, index) => buildMeatParts({ at: drop(point), size: 0.92, turn: index * 1.1 })),
        ...TOYS.flatMap(([x, along, size, turn], tone) =>
          buildToyBlockParts({ at: drop([x, along]), size, turn, tone }),
        ),
        ...placeSplatParts({ parts: buildPhoneBoothParts({}), turn: 0.3, at: drop([-7.6, 8]) }),
        ...placeSplatParts({
          parts: buildRoadSignParts({ height: 2.3, face: SignFace.EGG.value }),
          turn: -0.1,
          at: drop([6.6, 11.2]),
        }),
        ...placeSplatParts({ parts: buildOuthouseParts(), turn: -0.2, at: drop([7.6, 18.6]) }),
        ...buildDigiEggParts({
          at: drop([8.2, 11.3]),
          height: 1.25,
          pattern: EggPattern.SPOTS.value,
          mark: digitalPalette.signal.blue,
          isCradled: true,
        }),
        ...buildBrokenGroundParts({
          at: getSpot([10.6, 5.9]),
          columns: 6,
          rows: 4,
          away: 1,
          tones: { top: 0x9ad463, side: 0x7a5233, trace: digitalPalette.matrix[0] },
          random,
          bone: nativeForestBones.data,
        }),
        ...buildDataCubeParts({
          at: [cubeX, cubeY + 3.4, cubeZ],
          size: 0.9,
          turn: 0.6,
          tones: digitalPalette.data,
          bone: nativeForestBones.data,
        }),
        ...BOULDERS.flatMap(([x, along, size]) =>
          buildBoulderParts({ at: drop([x, along]), size, paint: paintRock, random }),
        ),
        {
          shape: joinSdfShapes(flowers),
          paint: ({ position }) => (Math.sin(position[0] * 0.9) > 0.3 ? propPalette.flowerGold : propPalette.flower),
          spacing: 0.045,
        },
      ],
      lamps: [
        { position: createPlacePoint(house)([0, 2, 4]), reach: 5 },
        { position: createPlacePoint({ at: getSpot([-7.6, 8]), turn: 0.3 })([0, 2.4, 1.6]), reach: 3.4 },
      ],
      motes: [
        {
          kind: SplatKind.WANDER.value,
          count: 50,
          low: [-15, 1, -origin - 21],
          high: [15, 4.6, -origin + 6],
          color: 0xfff08a,
          size: 0.1,
          amount: 1,
        },
        getDataColumn({ at: [cubeX, cubeY + 0.4, cubeZ], height: 5, color: digitalPalette.matrix[0], width: 1.4 }),
      ],
      motions: [
        {
          kind: SplatMotionKind.SLIDE.value,
          bone: nativeForestBones.data,
          along: [0, 1, 0],
          keys: [
            { at: 0, value: -0.18 },
            { at: 3, value: 0.22 },
            { at: 6, value: -0.18 },
          ],
        },
      ],
    };
  },
};
