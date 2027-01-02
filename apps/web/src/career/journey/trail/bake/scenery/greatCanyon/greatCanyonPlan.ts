import type { RegionPlan, RegionPoint } from "@/career/journey/trail/bake/region/RegionPlan";
import { buildBoulderParts } from "@/career/journey/trail/bake/scenery/buildBoulderParts";
import { type Mesa, buildMesaParts } from "@/career/journey/trail/bake/scenery/buildMesaParts";
import { type RockRow, buildRockRow } from "@/career/journey/trail/bake/scenery/buildRockRow";
import { createPlacePoint } from "@/career/journey/trail/bake/scenery/createPlacePoint";
import { buildDataCubeParts } from "@/career/journey/trail/bake/scenery/digital/buildDataCubeParts";
import { buildRoadSignParts } from "@/career/journey/trail/bake/scenery/digital/buildRoadSignParts";
import { buildShopStallParts } from "@/career/journey/trail/bake/scenery/digital/buildShopStallParts";
import { buildVendingMachineParts } from "@/career/journey/trail/bake/scenery/digital/buildVendingMachineParts";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { SignFace } from "@/career/journey/trail/bake/scenery/digital/SignFace";
import { buildCactusParts } from "@/career/journey/trail/bake/scenery/greatCanyon/buildCactusParts";
import { buildSkullGateParts } from "@/career/journey/trail/bake/scenery/greatCanyon/buildSkullGateParts";
import {
  buildStoneLiftParts,
  stoneLiftShape,
} from "@/career/journey/trail/bake/scenery/greatCanyon/buildStoneLiftParts";
import { greatCanyonBones } from "@/career/journey/trail/bake/scenery/greatCanyon/greatCanyonBones";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { SplatMotionKind } from "@/career/journey/trail/splat/SplatMotion";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const MESAS: readonly Mesa[] = [
  { point: [-13.2, 17], radius: 4.4, height: 6.7 },
  { point: [17.2, 17], radius: 4.4, height: 6.7 },
  { point: [-20.4, 11], radius: 5, height: 11.4 },
  { point: [23, 12.4], radius: 5.2, height: 12.2 },
  { point: [-27.6, 3.6], radius: 5, height: 7 },
  { point: [28, 4.4], radius: 5, height: 8 },
];
const ROCK_ROWS: readonly RockRow[] = [
  { from: [-15.4, 7.6], to: [-20, 2.4], base: 0, height: 2.2, depth: 3 },
  { from: [15.2, 9.4], to: [20.4, 3], base: 0, height: 2.4, depth: 3 },
];
const CACTI: readonly (readonly [...RegionPoint, size: number, turn: number])[] = [
  [-8.4, 3.2, 1.05, 0.3],
  [-7.6, 12.4, 1.35, -0.4],
  [6, 16.4, 0.9, 0.5],
  [15.6, 5, 1.1, 0.2],
  [-6.9, 20.4, 1, 0],
];
const BOULDERS: readonly (readonly [...RegionPoint, size: number])[] = [
  [-6.3, 13.4, 1.1],
  [-13.8, 3, 1.4],
  [6.4, 20, 1.1],
];
const LIFT = { point: [-9.2, 8.6], turn: 0.3 } as const;
const GATE = { point: [11.5, 13.6], turn: -0.34 } as const;
const SHOP = { point: [8.2, 7.2], turn: -0.2 } as const;

export const greatCanyonPlan: RegionPlan = {
  look: {
    ground: {
      base: [0xcf7a4b, 0xc77246],
      speck: 0xdf925f,
      edge: 0xa2502f,
      path: [0xf9dcab, 0xf3d19b],
      pathEdge: 0xb9683f,
      tuft: [0xc2a24a, 0x9c7f3c, 0xd8bd66],
    },
    rock: {
      top: [0xe39a63, 0xdb8f5b],
      rim: 0xf0b27a,
      side: [0xb9573a, 0xae4f36, 0xa34a34],
      deep: 0x873a2b,
      bands: [
        { height: 2.6, half: 0.34, tones: [0xcb7049, 0xc56a44] },
        { height: 5.4, half: 0.3, tones: [0xa24634, 0x9d4231] },
        { height: 8.4, half: 0.34, tones: [0xd98d5c, 0xd38655] },
      ],
    },
  },
  tufts: 14,
  pebbles: 44,
  clearings: [
    { from: LIFT.point, to: LIFT.point, radius: 2.2, lift: 0.1 },
    { from: SHOP.point, to: SHOP.point, radius: 1.8, lift: 0.05 },
    { from: [9.9, 12.6], to: [13.1, 13.6], radius: 2.4, lift: 0.1 },
  ],
  buildTerrain: (site) => [
    ...MESAS.flatMap((mesa) => buildMesaParts({ mesa, site })),
    ...ROCK_ROWS.flatMap((row) => buildRockRow({ row, site })),
  ],
  buildScenery: (site) => {
    const { drop, getSpot, paintRock, random, origin } = site;
    const lift = { at: getSpot(LIFT.point), turn: LIFT.turn };
    const inLift = createPlacePoint(lift);
    const [cubeX, cubeY, cubeZ] = getSpot([7.8, 16]);
    const cubes = [
      { at: [cubeX, cubeY + 5.4, cubeZ] as TrailVector, size: 0.95, turn: 0.4 },
      { at: [cubeX - 1.7, cubeY + 4.2, cubeZ] as TrailVector, size: 0.55, turn: 1.2 },
    ];
    const facing = [Math.sin(LIFT.turn), 0, Math.cos(LIFT.turn)] as const;
    return {
      parts: [
        ...placeSplatParts({ parts: buildStoneLiftParts(), ...lift }),
        ...placeSplatParts({ parts: buildSkullGateParts(), turn: GATE.turn, at: getSpot(GATE.point) }),
        ...placeSplatParts({ parts: buildShopStallParts(), turn: SHOP.turn, at: getSpot(SHOP.point) }),
        ...placeSplatParts({
          parts: buildRoadSignParts({ height: 2.4, face: SignFace.DANGER.value }),
          turn: 0.15,
          at: drop([-6.3, 14]),
        }),
        ...placeSplatParts({
          parts: buildVendingMachineParts({ color: digitalPalette.signal.blue, shade: 0x2553a4 }),
          turn: 0.35,
          at: drop([-13.4, 5.6]),
        }),
        ...CACTI.flatMap(([x, along, size, turn]) =>
          placeSplatParts({ parts: buildCactusParts({ size }), turn, at: drop([x, along]) }),
        ),
        ...BOULDERS.flatMap(([x, along, size]) =>
          buildBoulderParts({ at: drop([x, along]), size, paint: paintRock, random }),
        ),
        ...cubes.flatMap(({ at, size, turn }) =>
          buildDataCubeParts({ at, size, turn, tones: digitalPalette.data, bone: greatCanyonBones.data }),
        ),
      ],
      lamps: [
        { position: createPlacePoint({ at: getSpot(SHOP.point), turn: SHOP.turn })([0, 2.1, 1.6]), reach: 4.2 },
        { position: inLift([0, 2.4, 1.8]), reach: 4 },
      ],
      motes: [
        {
          kind: SplatKind.WANDER.value,
          count: 46,
          low: [-15, 1.4, -origin - 21],
          high: [15, 6, -origin],
          color: 0xffe0b0,
          size: 0.09,
          amount: 1.8,
        },
      ],
      motions: [
        {
          kind: SplatMotionKind.SLIDE.value,
          bone: greatCanyonBones.lift,
          along: [0, 1, 0],
          keys: [
            { at: 0, value: 0 },
            { at: 2, value: 0 },
            { at: 6.5, value: 4.5 },
            { at: 9, value: 4.5 },
            { at: 13, value: 0 },
          ],
        },
        {
          kind: SplatMotionKind.SWING.value,
          bone: greatCanyonBones.pulley,
          axis: facing,
          pivot: inLift(stoneLiftShape.pulley),
          angle: 3.6,
          speed: (Math.PI * 2) / 13,
        },
        {
          kind: SplatMotionKind.SLIDE.value,
          bone: greatCanyonBones.data,
          along: [0, 1, 0],
          keys: [
            { at: 0, value: -0.25 },
            { at: 2.6, value: 0.3 },
            { at: 5.2, value: -0.25 },
          ],
        },
      ],
    };
  },
};
