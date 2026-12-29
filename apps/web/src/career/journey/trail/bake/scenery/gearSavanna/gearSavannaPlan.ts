import { pickRegionSpots } from "@/career/journey/trail/bake/region/pickRegionSpots";
import { plantTrees } from "@/career/journey/trail/bake/region/plantTrees";
import type { RegionPlan, RegionPoint } from "@/career/journey/trail/bake/region/RegionPlan";
import { buildBoulderParts } from "@/career/journey/trail/bake/scenery/buildBoulderParts";
import { buildScrubParts } from "@/career/journey/trail/bake/scenery/buildScrubParts";
import { createPlacePoint } from "@/career/journey/trail/bake/scenery/createPlacePoint";
import { buildDataCubeParts } from "@/career/journey/trail/bake/scenery/digital/buildDataCubeParts";
import { buildPowerLineParts } from "@/career/journey/trail/bake/scenery/digital/buildPowerLineParts";
import { buildRailParts } from "@/career/journey/trail/bake/scenery/digital/buildRailParts";
import { buildRoadSignParts } from "@/career/journey/trail/bake/scenery/digital/buildRoadSignParts";
import { buildTrafficLightParts } from "@/career/journey/trail/bake/scenery/digital/buildTrafficLightParts";
import { buildTramParts } from "@/career/journey/trail/bake/scenery/digital/buildTramParts";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { getDataColumn } from "@/career/journey/trail/bake/scenery/digital/getDataColumn";
import { SignFace } from "@/career/journey/trail/bake/scenery/digital/SignFace";
import { buildAncestorCaveParts } from "@/career/journey/trail/bake/scenery/gearSavanna/buildAncestorCaveParts";
import { buildGearParts } from "@/career/journey/trail/bake/scenery/gearSavanna/buildGearParts";
import { gearSavannaBones } from "@/career/journey/trail/bake/scenery/gearSavanna/gearSavannaBones";
import { savannaPalette } from "@/career/journey/trail/bake/scenery/gearSavanna/savannaPalette";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import type { SdfWheel } from "@/career/journey/trail/bake/sdf/createSdfWheel";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import { SplatBone } from "@/career/journey/trail/splat/SplatBone";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { SplatModel } from "@/career/journey/trail/splat/SplatModel";
import { SplatMotionKind } from "@/career/journey/trail/splat/SplatMotion";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const GEARS = { point: [13.6, 15.4], turn: -0.3 } as const;
const TRAM = { point: [-10.8, 10.6], turn: 0.32 } as const;
const CAVE = { point: [-11.8, 19.6], turn: 0.42 } as const;
const POLES: readonly RegionPoint[] = [
  [15.4, 3.4],
  [8.2, 10],
  [7.4, 20.4],
];
const TURN_SPEED = 0.14;
const GIANT: SdfWheel = {
  radius: 5.2,
  width: 1.1,
  rim: 1.35,
  hub: 1.35,
  spokes: 6,
  spokeWidth: 0.95,
  teeth: 20,
  toothDepth: 0.75,
};
const DRIVER: SdfWheel = {
  radius: 2.45,
  width: 0.9,
  rim: 0.7,
  hub: 0.75,
  spokes: 5,
  spokeWidth: 0.5,
  teeth: 10,
  toothDepth: 0.7,
};
const MESH_ANGLE = (14 * Math.PI) / 20;
const MESH_DISTANCE = GIANT.radius + DRIVER.radius + 0.85;
const GIANT_CENTRE: TrailVector = [0, 1.5, 0];
const DRIVER_CENTRE: TrailVector = [
  Math.cos(MESH_ANGLE) * MESH_DISTANCE,
  GIANT_CENTRE[1] + Math.sin(MESH_ANGLE) * MESH_DISTANCE,
  0,
];
const BURIED: readonly (readonly [...RegionPoint, turn: number])[] = [
  [7.8, 5.4, -0.5],
  [-7, 4.6, 0.6],
  [12.6, 25, -0.3],
];
const LOST_GEAR: SdfWheel = {
  radius: 0.95,
  width: 0.4,
  rim: 0.34,
  hub: 0.32,
  spokes: 5,
  spokeWidth: 0.24,
  teeth: 11,
  toothDepth: 0.26,
};
const BOULDERS: readonly (readonly [...RegionPoint, size: number])[] = [
  [6.8, 7, 1],
  [-6.6, 17, 0.9],
  [-9, 26.4, 1.2],
];
export const gearSavannaPlan: RegionPlan = {
  look: {
    ground: {
      base: [0xd8bd5c, 0xcfb353],
      speck: 0xe6cf74,
      edge: 0xa3843a,
      path: [0xbf6b40, 0xb66339],
      pathEdge: 0x84472a,
      tuft: savannaPalette.grass,
    },
    rock: {
      top: [0xcfa574, 0xc59a69],
      rim: 0xddb685,
      side: [0xa3764f, 0x996d48, 0x8a603f],
      deep: 0x6d4a32,
      bands: [],
    },
  },
  tufts: 34,
  pebbles: 24,
  relief: 0.7,
  clearings: [
    { from: [9.8, 15], to: [15.4, 16.2], radius: 2.6, lift: 0 },
    { from: [-14.6, 11.8], to: [-7.4, 9.4], radius: 1.4, lift: 0.02 },
    { from: CAVE.point, to: [-10.6, 17], radius: 3, lift: 0.1 },
  ],
  buildTerrain: () => [],
  buildScenery: (site) => {
    const { drop, getSpot, paintRock, random, origin } = site;
    const gears = { at: getSpot(GEARS.point), turn: GEARS.turn };
    const tram = { at: getSpot(TRAM.point), turn: TRAM.turn };
    const cave = { at: getSpot(CAVE.point), turn: CAVE.turn };
    const [cubeX, cubeY, cubeZ] = getSpot([6.8, 16.8]);
    const inGears = createPlacePoint(gears);
    const facing = [Math.sin(GEARS.turn), 0, Math.cos(GEARS.turn)] as const;
    const [driverX, driverY] = DRIVER_CENTRE;
    const frame = joinSdfShapes([
      ...[-1.5, 1.5].map((side) =>
        createSdfCapsule({ from: [driverX + side, -0.4, -0.95], to: [driverX, driverY + 0.35, -0.8], radius: 0.2 }),
      ),
      createSdfCapsule({ from: [driverX - 1, 2.4, -0.92], to: [driverX + 1, 2.4, -0.92], radius: 0.13 }),
      createSdfCapsule({ from: [driverX, driverY, -1.1], to: [driverX, driverY, 0.3], radius: 0.2 }),
    ]);
    const grass = pickRegionSpots({
      site,
      count: 26,
      halfWidth: 16,
      trailRoom: 2.4,
      isAllowed: ([x, along]) =>
        Math.hypot(x - GEARS.point[0], along - GEARS.point[1]) > 4.4 &&
        Math.hypot(x - TRAM.point[0], along - TRAM.point[1]) > 4.4,
    });
    return {
      placements: plantTrees({
        site,
        models: [SplatModel.ACACIA_WIDE.value, SplatModel.ACACIA_YOUNG.value],
        count: 26,
        apart: 5,
        isAllowed: ([x, along]) =>
          Math.abs(x) > 9.6 &&
          !(x > 0 && x < 21 && along < 23) &&
          Math.hypot(x - TRAM.point[0], along - TRAM.point[1]) > 6.6 &&
          Math.hypot(x - CAVE.point[0], along - CAVE.point[1]) > 6.4,
      }),
      parts: [
        ...placeSplatParts({
          parts: [
            ...buildGearParts({ wheel: GIANT, centre: GIANT_CENTRE, bone: gearSavannaBones.giant, spacing: 0.07 }),
            ...buildGearParts({ wheel: DRIVER, centre: DRIVER_CENTRE, bone: gearSavannaBones.driver, spacing: 0.06 }),
            { shape: frame, paint: digitalPalette.dark[2], spacing: 0.055 },
          ],
          ...gears,
        }),
        ...placeSplatParts({
          parts: buildTramParts().map((part) => ({
            ...part,
            shape: turnSdfShape({ shape: part.shape, axis: "x", angle: -0.05, pivot: [0, 0.2, 0.7] }),
          })),
          ...tram,
        }),
        ...placeSplatParts({ parts: buildRailParts({ from: -6.4, to: 4.7 }), ...tram }),
        ...placeSplatParts({ parts: buildAncestorCaveParts({ paintRock }), ...cave }),
        ...buildPowerLineParts({ feet: POLES.map(getSpot), height: 6.2 }),
        ...BURIED.flatMap(([x, along, turn]) =>
          placeSplatParts({
            parts: buildGearParts({
              wheel: LOST_GEAR,
              centre: [0, 0.35, 0],
              bone: SplatBone.STILL.value,
              spacing: 0.046,
            }).map((part) => ({
              ...part,
              isTurningThroughGround: false,
              shape: turnSdfShape({ shape: part.shape, axis: "x", angle: -0.45, pivot: [0, 0, 0] }),
            })),
            turn,
            at: getSpot([x, along]),
          }),
        ),
        ...placeSplatParts({
          parts: buildRoadSignParts({ height: 2.4, face: SignFace.LEFT.value }),
          turn: -0.1,
          at: drop([6.6, 12.2]),
        }),
        ...placeSplatParts({
          parts: buildTrafficLightParts({ height: 3.2, lit: "amber" }),
          turn: 0.2,
          at: drop([-6.2, 12.6]),
        }),
        ...buildDataCubeParts({
          at: [cubeX, cubeY + 3.4, cubeZ],
          size: 0.9,
          turn: 0.4,
          tones: digitalPalette.data,
          bone: gearSavannaBones.data,
        }),
        ...BOULDERS.flatMap(([x, along, size]) =>
          buildBoulderParts({ at: drop([x, along]), size, paint: paintRock, random }),
        ),
        ...grass.flatMap((point) =>
          buildScrubParts({
            at: getSpot(point),
            size: 0.8 + random() * 0.5,
            stems: 6,
            tones: savannaPalette.grass,
            thickness: 0.048,
            random,
          }),
        ),
      ],
      lamps: [{ position: createPlacePoint(tram)([-1, 1.9, 2.4]), reach: 4 }],
      motes: [
        getDataColumn({ at: [cubeX, cubeY + 0.3, cubeZ], height: 5, color: digitalPalette.data[1], width: 0.5 }),
        {
          kind: SplatKind.WANDER.value,
          count: 80,
          low: [-15, 1.2, -origin - 30],
          high: [15, 5.4, -origin],
          color: 0xfff0b0,
          size: 0.1,
          amount: 1.8,
        },
      ],
      motions: [
        {
          kind: SplatMotionKind.SPIN.value,
          bone: gearSavannaBones.giant,
          axis: facing,
          pivot: inGears(GIANT_CENTRE),
          speed: TURN_SPEED,
        },
        {
          kind: SplatMotionKind.SPIN.value,
          bone: gearSavannaBones.driver,
          axis: facing,
          pivot: inGears(DRIVER_CENTRE),
          speed: -TURN_SPEED * 2,
        },
        {
          kind: SplatMotionKind.SLIDE.value,
          bone: gearSavannaBones.data,
          along: [0, 1, 0],
          keys: [
            { at: 0, value: -0.25 },
            { at: 2.8, value: 0.3 },
            { at: 5.6, value: -0.25 },
          ],
        },
      ],
    };
  },
};
