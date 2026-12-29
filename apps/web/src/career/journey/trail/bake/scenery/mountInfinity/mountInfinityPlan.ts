import type { RegionPlan, RegionPoint } from "@/career/journey/trail/bake/region/RegionPlan";
import { buildBoulderParts } from "@/career/journey/trail/bake/scenery/buildBoulderParts";
import { createPlacePoint } from "@/career/journey/trail/bake/scenery/createPlacePoint";
import { buildBrokenGroundParts } from "@/career/journey/trail/bake/scenery/digital/buildBrokenGroundParts";
import { buildDataCubeParts } from "@/career/journey/trail/bake/scenery/digital/buildDataCubeParts";
import { buildMonitorStackParts } from "@/career/journey/trail/bake/scenery/digital/buildMonitorStackParts";
import { buildPhoneBoothParts } from "@/career/journey/trail/bake/scenery/digital/buildPhoneBoothParts";
import { getDataColumn } from "@/career/journey/trail/bake/scenery/digital/getDataColumn";
import { buildDataPylonParts } from "@/career/journey/trail/bake/scenery/mountInfinity/buildDataPylonParts";
import { buildFloatingRockParts } from "@/career/journey/trail/bake/scenery/mountInfinity/buildFloatingRockParts";
import {
  buildInfinityGateParts,
  infinityGateShape,
} from "@/career/journey/trail/bake/scenery/mountInfinity/buildInfinityGateParts";
import { buildMachineTowerParts } from "@/career/journey/trail/bake/scenery/mountInfinity/buildMachineTowerParts";
import { type Spire, buildSpireParts } from "@/career/journey/trail/bake/scenery/mountInfinity/buildSpireParts";
import { infinityPalette } from "@/career/journey/trail/bake/scenery/mountInfinity/infinityPalette";
import { mountInfinityBones } from "@/career/journey/trail/bake/scenery/mountInfinity/mountInfinityBones";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { type SplatMotion, SplatMotionKind } from "@/career/journey/trail/splat/SplatMotion";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const GATE = { point: [2.2, 26.6], turn: -0.05 } as const;
const SPIRES: readonly Spire[] = [
  { point: [-10.4, 6.4], height: 6.4, radius: 1.5, isCracked: true },
  { point: [-14.6, 11.6], height: 9.4, radius: 2.2, isCracked: true },
  { point: [-10.4, 18.4], height: 6, radius: 1.5, isCracked: true },
  { point: [-21.4, 17.6], height: 11.6, radius: 2.8 },
  { point: [-15, 26], height: 11, radius: 2.8, isCracked: true },
  { point: [-7.6, 31], height: 10, radius: 2.4, isCracked: true },
  { point: [-20, 37], height: 14, radius: 3.4 },
  { point: [19.6, 11], height: 7.4, radius: 1.9, isCracked: true },
  { point: [12.6, 22], height: 6.6, radius: 1.6, isCracked: true },
  { point: [23.4, 20.4], height: 12, radius: 3 },
  { point: [12.4, 31], height: 11, radius: 2.6, isCracked: true },
  { point: [24, 35], height: 14.4, radius: 3.4 },
];
const ROCKS = [
  { point: [-7.4, 11.4], lift: 3.6, size: 1, bone: mountInfinityBones.firstRock, time: 5.6 },
  { point: [8.4, 15.2], lift: 4.4, size: 1.15, bone: mountInfinityBones.secondRock, time: 7 },
  { point: [-6.2, 21.6], lift: 3.8, size: 1.3, bone: mountInfinityBones.thirdRock, time: 6.2 },
] as const;
const CUBES: readonly (readonly [...RegionPoint, size: number])[] = [
  [16.4, 11.4, 1],
  [8.6, 8.6, 0.6],
  [8.4, 18.6, 0.9],
];
const TOWER = { point: [12.8, 14], turn: -0.3 } as const;
const PYLONS: readonly (readonly [...RegionPoint, height: number])[] = [
  [-6.6, 7.4, 2.8],
  [6.7, 11.4, 3],
  [-6.6, 16.6, 3.2],
  [6.9, 20.4, 3.4],
];
const GRID = 2.2;
const BOULDERS: readonly (readonly [...RegionPoint, size: number])[] = [
  [7.2, 3.4, 1.2],
  [-8.6, 2.6, 1.3],
  [-12.4, 15, 1.4],
  [8, 24, 1.4],
];

export const mountInfinityPlan: RegionPlan = {
  look: {
    ground: {
      base: [0x57526c, 0x504b64],
      speck: 0x6a6581,
      edge: 0x353148,
      path: [0xc6bfdc, 0xbab2d2],
      pathEdge: 0x6d6588,
      tuft: [0x5f5a86, 0x46426a, 0x7f78ab],
    },
    rock: {
      top: [0x736d8d, 0x6a6482],
      rim: 0x8c86a6,
      side: [0x4a455d, 0x444056, 0x3b374b],
      deep: 0x2a2738,
      bands: [],
    },
  },
  tufts: 12,
  pebbles: 50,
  relief: 0.9,
  clearings: [
    { from: [2.2, 25.2], to: [2.2, 28], radius: 3.8, lift: 0 },
    { from: TOWER.point, to: TOWER.point, radius: 3.4, lift: 0.1 },
  ],
  paintGround: ({ x, along }) => {
    const isLine = [x, along].some((value) => Math.abs(value / GRID - Math.round(value / GRID)) < 0.022);
    return isLine ? infinityPalette.wire[0] : undefined;
  },
  buildTerrain: (site) => SPIRES.flatMap((spire) => buildSpireParts({ spire, site })),
  buildScenery: (site) => {
    const { drop, getSpot, paintRock, random, origin } = site;
    const gate = { at: getSpot(GATE.point), turn: GATE.turn };
    const inGate = createPlacePoint(gate);
    const facing = [Math.sin(GATE.turn), 0, Math.cos(GATE.turn)] as const;
    const pivot = inGate(infinityGateShape.portal);
    const tower = { at: getSpot(TOWER.point), turn: TOWER.turn };
    const rocks = ROCKS.map(({ point, lift, ...rock }) => {
      const [x, y, z] = getSpot(point);
      return { ...rock, at: [x, y + lift, z] as TrailVector };
    });
    return {
      parts: [
        ...placeSplatParts({ parts: buildInfinityGateParts(), ...gate }),
        ...rocks.flatMap(({ at, size, bone }) => buildFloatingRockParts({ at, size, bone, paint: paintRock })),
        ...placeSplatParts({ parts: buildMachineTowerParts({ paintRock }), ...tower }),
        ...PYLONS.flatMap(([x, along, height]) =>
          placeSplatParts({ parts: buildDataPylonParts({ height }), turn: x > 0 ? -0.2 : 0.2, at: drop([x, along]) }),
        ),
        ...CUBES.flatMap(([x, along, size], index) => {
          const [atX, y, z] = drop([x, along]);
          return buildDataCubeParts({
            at: [atX, y + size * 1.3, z],
            size,
            turn: index * 0.8,
            tones: infinityPalette.rune,
            bone: mountInfinityBones.data,
          });
        }),
        ...placeSplatParts({ parts: buildMonitorStackParts(), turn: 0.3, at: drop([-7.4, 4.4]) }),
        ...placeSplatParts({ parts: buildPhoneBoothParts({}), turn: 0.25, at: drop([-7.2, 13.8]) }),
        ...[
          { point: [7.8, 6.9] as const, away: 1 as const },
          { point: [-7.6, 11.4] as const, away: -1 as const },
        ].flatMap(({ point, away }) =>
          buildBrokenGroundParts({
            at: getSpot(point),
            columns: 6,
            rows: 4,
            away,
            tones: { top: 0x7a7496, side: 0x353a4c, trace: infinityPalette.rune[0] },
            random,
            bone: mountInfinityBones.data,
          }),
        ),
        ...BOULDERS.flatMap(([x, along, size]) =>
          buildBoulderParts({ at: drop([x, along]), size, paint: paintRock, random }),
        ),
      ],
      motes: [
        ...[...PYLONS, [-15, 9] as const, [15, 18] as const].map(([x, along]) =>
          getDataColumn({ at: drop([x, along]), height: 6, color: infinityPalette.rune[0], width: 0.4 }),
        ),
        {
          kind: SplatKind.WANDER.value,
          count: 60,
          low: [-14, 1.4, -origin - 28],
          high: [14, 7, -origin],
          color: 0x9dffc8,
          size: 0.11,
          amount: 1.8,
        },
        {
          kind: SplatKind.RISE.value,
          count: 40,
          low: [pivot[0] - 2.6, pivot[1] - 2.6, pivot[2] + 0.4],
          high: [pivot[0] + 2.6, pivot[1] + 1, pivot[2] + 1.4],
          color: 0xd6ffe9,
          size: 0.12,
          amount: 3.4,
        },
      ],
      motions: [
        {
          kind: SplatMotionKind.SPIN.value,
          bone: mountInfinityBones.radar,
          axis: [0, 1, 0],
          pivot: tower.at,
          speed: 0.6,
        },
        {
          kind: SplatMotionKind.SLIDE.value,
          bone: mountInfinityBones.data,
          along: [0, 1, 0],
          keys: [
            { at: 0, value: -0.2 },
            { at: 2.5, value: 0.28 },
            { at: 5, value: -0.2 },
          ],
        },
        {
          kind: SplatMotionKind.SPIN.value,
          bone: mountInfinityBones.portal,
          axis: facing,
          pivot,
          speed: 0.7,
        },
        {
          kind: SplatMotionKind.SPIN.value,
          bone: mountInfinityBones.ring,
          axis: facing,
          pivot,
          speed: -0.12,
        },
        ...ROCKS.map(({ bone, time }): SplatMotion => ({
          kind: SplatMotionKind.SLIDE.value,
          bone,
          along: [0, 1, 0],
          keys: [
            { at: 0, value: -0.3 },
            { at: time / 2, value: 0.35 },
            { at: time, value: -0.3 },
          ],
        })),
      ],
    };
  },
};
