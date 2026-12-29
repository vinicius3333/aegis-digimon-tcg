import type { RegionPlan, RegionPoint } from "@/career/journey/trail/bake/region/RegionPlan";
import { buildBoulderParts } from "@/career/journey/trail/bake/scenery/buildBoulderParts";
import { buildMushroomParts } from "@/career/journey/trail/bake/scenery/buildMushroomParts";
import { buildScrubParts } from "@/career/journey/trail/bake/scenery/buildScrubParts";
import { createPlacePoint } from "@/career/journey/trail/bake/scenery/createPlacePoint";
import { buildDataCubeParts } from "@/career/journey/trail/bake/scenery/digital/buildDataCubeParts";
import { buildRoadSignParts } from "@/career/journey/trail/bake/scenery/digital/buildRoadSignParts";
import { buildSignpostParts } from "@/career/journey/trail/bake/scenery/digital/buildSignpostParts";
import { buildTrafficLightParts } from "@/career/journey/trail/bake/scenery/digital/buildTrafficLightParts";
import { buildVendingMachineParts } from "@/career/journey/trail/bake/scenery/digital/buildVendingMachineParts";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { getDataColumn } from "@/career/journey/trail/bake/scenery/digital/getDataColumn";
import { SignFace } from "@/career/journey/trail/bake/scenery/digital/SignFace";
import { fadeSplatParts } from "@/career/journey/trail/bake/scenery/fadeSplatParts";
import { buildMossLogParts } from "@/career/journey/trail/bake/scenery/mistyTrees/buildMossLogParts";
import { buildOldTreeParts } from "@/career/journey/trail/bake/scenery/mistyTrees/buildOldTreeParts";
import { mistyPalette } from "@/career/journey/trail/bake/scenery/mistyTrees/mistyPalette";
import { mistyTreesBones } from "@/career/journey/trail/bake/scenery/mistyTrees/mistyTreesBones";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { SplatMotionKind } from "@/career/journey/trail/splat/SplatMotion";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type OldTree = { point: RegionPoint; height: number; radius: number; crown: number; lean: number; facing?: number };

const GIANT = { point: [12, 14.2], turn: -0.36, height: 9.4, radius: 2.1, crown: 4 } as const;
const TREES: readonly OldTree[] = [
  { point: [-9.8, 9.6], height: 7.6, radius: 1.15, crown: 2.7, lean: 1.2, facing: 0.35 },
  { point: [-13.6, 4], height: 8.2, radius: 0.95, crown: 3, lean: -0.6 },
  { point: [-9.2, 18.4], height: 8.4, radius: 1.2, crown: 3, lean: 0.8, facing: 0.25 },
  { point: [-15.4, 13.4], height: 9, radius: 1.1, crown: 3.4, lean: 0.6 },
  { point: [-20.4, 8.4], height: 9, radius: 1.1, crown: 3.6, lean: 0.4 },
  { point: [-22, 17], height: 10, radius: 1.2, crown: 3.8, lean: 0 },
  { point: [16.6, 5], height: 7.4, radius: 1.1, crown: 2.7, lean: -0.8, facing: -0.4 },
  { point: [18.6, 9.4], height: 8.8, radius: 1.1, crown: 3.4, lean: -0.4 },
  { point: [18.8, 18.2], height: 9.6, radius: 1.2, crown: 3.6, lean: -0.6 },
  { point: [25, 13], height: 9.6, radius: 1.2, crown: 3.8, lean: 0 },
  { point: [24, 3.4], height: 8.6, radius: 1, crown: 3.4, lean: 0 },
  { point: [-27.4, 3], height: 9, radius: 1.1, crown: 3.6, lean: 0 },
  { point: [-28.6, 12.6], height: 9.6, radius: 1.2, crown: 3.8, lean: 0 },
];
const LAST_LASTING_TREE = 13;
const MUSHROOMS: readonly (readonly [...RegionPoint, size: number, tone: "teal" | "violet"])[] = [
  [-8.6, 5.8, 1.15, "teal"],
  [11.4, 8, 1.2, "violet"],
  [-10.4, 15.4, 1.25, "violet"],
  [6.6, 15.8, 0.85, "teal"],
  [14.6, 10, 1, "teal"],
  [-12.2, 7, 0.9, "violet"],
  [7.6, 11.6, 0.6, "teal"],
];
const BOULDERS: readonly (readonly [...RegionPoint, size: number])[] = [
  [6.6, 2.8, 1.1],
  [-6.6, 10.8, 0.9],
  [-7.6, 20, 1.2],
];
const FERNS: readonly (readonly [...RegionPoint, size: number])[] = [
  [-8.4, 7.4, 0.95],
  [8.8, 4.8, 0.9],
  [7.8, 18.6, 1],
  [13.6, 8.4, 0.9],
  [-11.4, 12.4, 1],
];

export const mistyTreesPlan: RegionPlan = {
  look: {
    ground: {
      base: [0x568673, 0x4f7e6d],
      speck: 0x6b9b81,
      edge: 0x3a6157,
      path: [0xdcd9b6, 0xd2cfaa],
      pathEdge: 0x8f9478,
      tuft: [0x66a184, 0x457a68, 0x82b893],
    },
    rock: {
      top: [0x79a887, 0x6d9c7e],
      rim: 0x8db896,
      side: [0x62727a, 0x5a6a73, 0x4e5d67],
      deep: 0x3b4852,
      bands: [],
    },
  },
  tufts: 34,
  pebbles: 26,
  relief: 0.8,
  clearings: [
    { from: GIANT.point, to: GIANT.point, radius: 3, lift: 0.2 },
    { from: [-10.4, 5], to: [-7.4, 4.2], radius: 1.4, lift: 0 },
  ],
  buildTerrain: () => [],
  buildScenery: (site) => {
    const { drop, getSpot, paintRock, random, origin } = site;
    const giant = { at: getSpot(GIANT.point), turn: GIANT.turn };
    const inGiant = createPlacePoint(giant);
    const vending = { at: drop([-7.8, 13.2]), turn: 0.3 };
    const [columnX, columnY, columnZ] = getSpot([8.4, 9.6]);
    return {
      parts: [
        ...fadeSplatParts(
          placeSplatParts({
            parts: buildOldTreeParts({
              ...GIANT,
              lean: 0.5,
              phase: 0.5,
              spacing: 0.062,
              isHollow: true,
              hasFace: true,
            }),
            ...giant,
          }),
        ),
        ...TREES.flatMap(({ point, facing, ...tree }, index) => {
          const parts = placeSplatParts({
            parts: buildOldTreeParts({
              ...tree,
              phase: index * 1.3,
              spacing: Math.abs(point[0]) > 17 ? 0.105 : 0.075,
              hasFace: facing !== undefined,
            }),
            turn: facing ?? index * 0.9,
            at: drop(point),
          });
          return point[1] > LAST_LASTING_TREE ? fadeSplatParts(parts) : parts;
        }),
        ...placeSplatParts({
          parts: buildSignpostParts({
            height: 2.9,
            boards: [
              { level: 2.55, turn: 0.2, length: 1.5 },
              { level: 2, turn: 2.95, length: 1.4 },
              { level: 1.45, turn: -0.5, length: 1.2 },
            ],
          }),
          turn: 0,
          at: drop([7.2, 5.4]),
        }),
        ...placeSplatParts({
          parts: buildSignpostParts({
            height: 2.6,
            boards: [
              { level: 2.25, turn: 2.8, length: 1.4 },
              { level: 1.7, turn: -0.25, length: 1.35 },
            ],
          }),
          turn: 0,
          at: drop([-6.6, 6.6]),
        }),
        ...placeSplatParts({
          parts: buildRoadSignParts({ height: 2.4, face: SignFace.LEFT.value }),
          turn: -0.1,
          at: drop([6.7, 13.2]),
        }),
        ...placeSplatParts({
          parts: buildRoadSignParts({ height: 2.4, face: SignFace.RIGHT.value }),
          turn: 0.1,
          at: drop([-6.3, 16.2]),
        }),
        ...placeSplatParts({
          parts: buildTrafficLightParts({ height: 3.4, lit: "green" }),
          turn: -0.15,
          at: drop([9.6, 7.4]),
        }),
        ...placeSplatParts({
          parts: buildVendingMachineParts({ color: 0x3aa58e, shade: 0x2a7a6d }),
          ...vending,
        }),
        ...buildDataCubeParts({
          at: [columnX, columnY + 4.6, columnZ],
          size: 0.8,
          turn: 0.7,
          tones: digitalPalette.data,
          bone: mistyTreesBones.data,
        }),
        ...buildMushroomParts({ at: inGiant([0.1, 0.1, 1.1]), size: 0.62, tones: mistyPalette.teal }),
        ...MUSHROOMS.flatMap(([x, along, size, tone]) =>
          buildMushroomParts({ at: drop([x, along]), size, tones: mistyPalette[tone] }),
        ),
        ...placeSplatParts({ parts: buildMossLogParts(), turn: 0.45, at: drop([-9, 4.4]) }),
        ...BOULDERS.flatMap(([x, along, size]) =>
          buildBoulderParts({ at: drop([x, along]), size, paint: paintRock, random }),
        ),
        ...FERNS.flatMap(([x, along, size]) =>
          buildScrubParts({
            at: drop([x, along]),
            size,
            stems: 7,
            tones: [mistyPalette.moss[0], mistyPalette.moss[1], mistyPalette.foliage[2]],
            thickness: 0.05,
            isForked: true,
            random,
          }),
        ),
      ],
      lamps: [
        { position: createPlacePoint(vending)([0, 1.6, 1.6]), reach: 4.4 },
        { position: inGiant([0, 1.9, 1.5]), reach: 6 },
        ...MUSHROOMS.map(([x, along, size]) => {
          const [atX, y, z] = drop([x, along]);
          return { position: [atX, y + size * 1.9, z + 0.5] as TrailVector, reach: 2.6 * size };
        }),
      ],
      motes: [
        getDataColumn({ at: [columnX, columnY + 0.3, columnZ], height: 5, color: digitalPalette.data[0], width: 0.5 }),
        {
          kind: SplatKind.WANDER.value,
          count: 70,
          low: [-14, 1.6, -origin - 21],
          high: [14, 5.6, -origin],
          color: 0xb9fff0,
          size: 0.13,
          amount: 1.8,
        },
        {
          kind: SplatKind.FALL.value,
          count: 60,
          low: [-15, 7, -origin - 21],
          high: [15, 9, -origin],
          color: 0x8fc79a,
          size: 0.12,
          amount: 6,
        },
      ],
      motions: [
        {
          kind: SplatMotionKind.SLIDE.value,
          bone: mistyTreesBones.data,
          along: [0, 1, 0],
          keys: [
            { at: 0, value: -0.25 },
            { at: 3, value: 0.3 },
            { at: 6, value: -0.25 },
          ],
        },
      ],
      fade: { distance: origin + GIANT.point[1], clearAt: 20, solidAt: 24.2 },
    };
  },
};
