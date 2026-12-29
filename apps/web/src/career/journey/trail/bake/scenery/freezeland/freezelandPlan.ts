import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { plantTrees } from "@/career/journey/trail/bake/region/plantTrees";
import type { RegionPlan, RegionPoint } from "@/career/journey/trail/bake/region/RegionPlan";
import { type RockRow, buildRockRow } from "@/career/journey/trail/bake/scenery/buildRockRow";
import { createPlacePoint } from "@/career/journey/trail/bake/scenery/createPlacePoint";
import { buildDigiEggParts } from "@/career/journey/trail/bake/scenery/digital/buildDigiEggParts";
import { buildPhoneBoothParts } from "@/career/journey/trail/bake/scenery/digital/buildPhoneBoothParts";
import { buildPowerLineParts } from "@/career/journey/trail/bake/scenery/digital/buildPowerLineParts";
import { buildRoadSignParts } from "@/career/journey/trail/bake/scenery/digital/buildRoadSignParts";
import { buildVendingMachineParts } from "@/career/journey/trail/bake/scenery/digital/buildVendingMachineParts";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { EggPattern } from "@/career/journey/trail/bake/scenery/digital/EggPattern";
import { getDataColumn } from "@/career/journey/trail/bake/scenery/digital/getDataColumn";
import { SignFace } from "@/career/journey/trail/bake/scenery/digital/SignFace";
import { type Drift, buildDriftParts } from "@/career/journey/trail/bake/scenery/freezeland/buildDriftParts";
import {
  buildIceSanctuaryParts,
  iceSanctuaryShape,
} from "@/career/journey/trail/bake/scenery/freezeland/buildIceSanctuaryParts";
import { buildIglooParts } from "@/career/journey/trail/bake/scenery/freezeland/buildIglooParts";
import { buildStoveParts } from "@/career/journey/trail/bake/scenery/freezeland/buildStoveParts";
import { freezelandBones } from "@/career/journey/trail/bake/scenery/freezeland/freezelandBones";
import { icePalette } from "@/career/journey/trail/bake/scenery/freezeland/icePalette";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { SplatModel } from "@/career/journey/trail/splat/SplatModel";
import { SplatMotionKind } from "@/career/journey/trail/splat/SplatMotion";

const SANCTUARY = { point: [12, 14.4], turn: -0.3 } as const;
const BOOTH = { point: [-6.7, 11.8], turn: 0.24 } as const;
const POLES: readonly RegionPoint[] = [
  [-17.4, 7],
  [-9.6, 16.6],
];
const IGLOO = { point: [-9.8, 8.8], turn: 0.42 } as const;
const STOVE: RegionPoint = [-7, 4.4];
const POND = { x: 9.4, along: 6.6, width: 3.6, depth: 2.3 } as const;
const DRIFTS: readonly Drift[] = [
  { point: [-14.6, 4.4], width: 3.6, height: 1.5, depth: 2.2 },
  { point: [-13.4, 12.6], width: 3.4, height: 1.4, depth: 2 },
  { point: [16, 7.4], width: 3.2, height: 1.5, depth: 2.4 },
  { point: [6.8, 17.6], width: 1.7, height: 0.7, depth: 1.2 },
  { point: [-6.7, 14.4], width: 1.6, height: 0.6, depth: 1.1 },
  { point: [12.4, 2.4], width: 2.8, height: 1, depth: 1.4 },
];
const ICE_ROWS: readonly RockRow[] = [
  { from: [-14.4, 19], to: [-34, 13], base: 0, height: 4.2, depth: 5 },
  { from: [18.6, 19.6], to: [35, 14], base: 0, height: 4.6, depth: 5 },
];
export const freezelandPlan: RegionPlan = {
  look: {
    ground: {
      base: [0xeaf3fc, 0xdfebf8],
      speck: 0xffffff,
      edge: 0xb7cde2,
      path: [0xdcb07c, 0xd2a470],
      pathEdge: 0xa98a6c,
      tuft: [0xc4d8e6, 0xa3bfd4, 0xeaf6ff],
    },
    rock: {
      top: [0xf3f9ff, 0xe6f1fb],
      rim: 0xffffff,
      side: [0x9cc4e4, 0x90bade, 0x7eabd4],
      deep: 0x5f90c0,
      bands: [],
    },
  },
  tufts: 14,
  pebbles: 10,
  relief: 0.8,
  clearings: [
    { from: SANCTUARY.point, to: SANCTUARY.point, radius: 4, lift: 0.1 },
    { from: IGLOO.point, to: STOVE, radius: 2.5, lift: 0.05 },
    { from: [7.4, POND.along], to: [11.4, POND.along], radius: 2, lift: -0.12 },
  ],
  paintGround: ({ x, along }) => {
    const reach = Math.hypot((x - POND.x) / POND.width, (along - POND.along) / POND.depth);
    const shore = reach + (getSplatNoise({ x: x * 0.9, y: 4, z: along * 0.9 }) - 0.5) * 0.3;
    if (shore > 1) {
      return undefined;
    }
    if (shore > 0.93 || Math.abs(getSplatNoise({ x: x * 0.7, y: 8, z: along * 0.7 }) - 0.5) < 0.016) {
      return icePalette.pond[2];
    }
    return getSplatNoise({ x: x * 0.3 + along * 0.5, y: 1, z: 2 }) > 0.55 ? icePalette.pond[1] : icePalette.pond[0];
  },
  buildTerrain: (site) => [
    ...ICE_ROWS.flatMap((row) => buildRockRow({ row, site })),
    ...DRIFTS.flatMap((drift) => buildDriftParts({ drift, site })),
  ],
  buildScenery: (site) => {
    const { drop, getSpot, origin } = site;
    const sanctuary = { at: getSpot(SANCTUARY.point), turn: SANCTUARY.turn };
    const igloo = { at: getSpot(IGLOO.point), turn: IGLOO.turn };
    const inIgloo = createPlacePoint(igloo);
    const stove = { at: drop(STOVE), turn: 0.3 };
    const vending = { at: drop([7.2, 10.8]), turn: -0.2 };
    const crest = createPlacePoint(sanctuary)(iceSanctuaryShape.crest);
    const smoke = createPlacePoint(stove)([0.75, 2.8, -0.2]);
    return {
      placements: plantTrees({
        site,
        models: [SplatModel.SNOW_PINE_TALL.value, SplatModel.SNOW_PINE_YOUNG.value],
        count: 34,
        apart: 3.2,
        isAllowed: ([x, along]) =>
          Math.hypot(x - SANCTUARY.point[0], along - SANCTUARY.point[1]) > 6 &&
          Math.hypot(x - IGLOO.point[0], along - IGLOO.point[1]) > 4.6 &&
          Math.hypot(x - STOVE[0], along - STOVE[1]) > 3 &&
          !(x > 5 && x < 14 && along < 12),
      }),
      parts: [
        ...placeSplatParts({ parts: buildIceSanctuaryParts(), ...sanctuary }),
        ...placeSplatParts({ parts: buildIglooParts(), ...igloo }),
        ...placeSplatParts({ parts: buildStoveParts(), ...stove }),
        ...placeSplatParts({
          parts: buildVendingMachineParts({ color: digitalPalette.signal.blue, shade: 0x2553a4, isFrozen: true }),
          ...vending,
        }),
        ...placeSplatParts({ parts: buildPhoneBoothParts({ isSnowy: true }), turn: BOOTH.turn, at: drop(BOOTH.point) }),
        ...buildPowerLineParts({ feet: POLES.map(getSpot), height: 6.4, isSnowy: true }),
        ...placeSplatParts({
          parts: buildRoadSignParts({ height: 2.3, face: SignFace.DANGER.value }),
          turn: -0.15,
          at: drop([13.6, 7.6]),
        }),
        ...buildDigiEggParts({
          at: drop([-12.6, 5.6]),
          height: 1.3,
          pattern: EggPattern.ZIGZAG.value,
          mark: digitalPalette.signal.blue,
          isCradled: true,
        }),
      ],
      lamps: [
        { position: createPlacePoint(stove)([0, 0.8, 1.2]), reach: 4.4 },
        { position: createPlacePoint(vending)([0, 1.6, 1.5]), reach: 3.6 },
        { position: inIgloo([0, 0.9, 3.8]), reach: 4.4 },
      ],
      motes: [
        {
          kind: SplatKind.FALL.value,
          count: 420,
          low: [-17, 8, -origin - 22],
          high: [17, 13, -origin],
          color: 0xffffff,
          size: 0.13,
          amount: 6,
        },
        {
          kind: SplatKind.RISE.value,
          count: 22,
          low: [smoke[0] - 0.12, smoke[1], smoke[2] - 0.12],
          high: [smoke[0] + 0.12, smoke[1] + 0.2, smoke[2] + 0.12],
          color: 0xc9d3e2,
          size: 0.26,
          amount: 2.6,
        },
        getDataColumn({ at: [crest[0], crest[1] + 0.6, crest[2]], height: 5, color: icePalette.core[0], width: 0.7 }),
      ],
      motions: [
        {
          kind: SplatMotionKind.SLIDE.value,
          bone: freezelandBones.crest,
          along: [0, 1, 0],
          keys: [
            { at: 0, value: -0.2 },
            { at: 2.4, value: 0.25 },
            { at: 4.8, value: -0.2 },
          ],
        },
        {
          kind: SplatMotionKind.SPIN.value,
          bone: freezelandBones.crest,
          axis: [0, 1, 0],
          pivot: crest,
          speed: 0.8,
        },
      ],
    };
  },
};
