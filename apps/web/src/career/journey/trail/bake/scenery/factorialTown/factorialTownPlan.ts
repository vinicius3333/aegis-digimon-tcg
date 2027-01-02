import type { RegionPlan, RegionPoint } from "@/career/journey/trail/bake/region/RegionPlan";
import { createPlacePoint } from "@/career/journey/trail/bake/scenery/createPlacePoint";
import { buildBarrierParts } from "@/career/journey/trail/bake/scenery/digital/buildBarrierParts";
import { buildPipeParts } from "@/career/journey/trail/bake/scenery/digital/buildPipeParts";
import { buildRoadSignParts } from "@/career/journey/trail/bake/scenery/digital/buildRoadSignParts";
import { buildTrafficConeParts } from "@/career/journey/trail/bake/scenery/digital/buildTrafficConeParts";
import { buildVendingMachineParts } from "@/career/journey/trail/bake/scenery/digital/buildVendingMachineParts";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { SignFace } from "@/career/journey/trail/bake/scenery/digital/SignFace";
import { buildBlockParts } from "@/career/journey/trail/bake/scenery/factorialTown/buildBlockParts";
import {
  buildControlTowerParts,
  controlTowerShape,
} from "@/career/journey/trail/bake/scenery/factorialTown/buildControlTowerParts";
import {
  buildConveyorParts,
  conveyorShape,
} from "@/career/journey/trail/bake/scenery/factorialTown/buildConveyorParts";
import { buildFactoryParts, factoryShape } from "@/career/journey/trail/bake/scenery/factorialTown/buildFactoryParts";
import { buildSewerParts } from "@/career/journey/trail/bake/scenery/factorialTown/buildSewerParts";
import { buildTankParts, tankShape } from "@/career/journey/trail/bake/scenery/factorialTown/buildTankParts";
import { factorialPalette } from "@/career/journey/trail/bake/scenery/factorialTown/factorialPalette";
import { factorialTownBones } from "@/career/journey/trail/bake/scenery/factorialTown/factorialTownBones";
import { fadeSplatParts } from "@/career/journey/trail/bake/scenery/fadeSplatParts";
import { buildGearParts } from "@/career/journey/trail/bake/scenery/gearSavanna/buildGearParts";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import type { SdfWheel } from "@/career/journey/trail/bake/sdf/createSdfWheel";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { SplatBone } from "@/career/journey/trail/splat/SplatBone";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { SplatMotionKind } from "@/career/journey/trail/splat/SplatMotion";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Block = { point: RegionPoint; halfWidth: number; height: number; turn: number };

const FACTORY = { point: [12, 14], turn: -0.3 } as const;
const CONVEYOR = { point: [-10.2, 7.6], turn: 0.34 } as const;
const TANK = { point: [-11.6, 14.6], turn: 0.1 } as const;
const TOWER = { point: [6.4, 20.2], turn: 0.2 } as const;
const SEWER = { point: [8.3, 6.3], turn: -0.25 } as const;
const GEARS = { point: [-7, 12.4], turn: 0.28 } as const;
const GANTRY = 14.4;
const GANTRY_HEIGHT = 6.7;
const BIG_GEAR: SdfWheel = {
  radius: 0.95,
  width: 0.34,
  rim: 0.32,
  hub: 0.34,
  spokes: 5,
  spokeWidth: 0.24,
  teeth: 12,
  toothDepth: 0.22,
};
const SMALL_GEAR: SdfWheel = { ...BIG_GEAR, radius: 0.55, rim: 0.24, hub: 0.22, spokes: 4, spokeWidth: 0.16, teeth: 8 };
const BIG_GEAR_CENTRE: TrailVector = [0, 1.15, 0];
const SMALL_GEAR_CENTRE: TrailVector = [1.36, 2, 0];
const BLOCKS: readonly Block[] = [
  { point: [-19.4, 11], halfWidth: 3, height: 7.4, turn: 0.4 },
  { point: [-25, 17.6], halfWidth: 3.6, height: 10, turn: 0.3 },
  { point: [-18.4, 20], halfWidth: 2.8, height: 8.6, turn: 0.2 },
  { point: [-24.6, 5], halfWidth: 3, height: 6, turn: 0.5 },
  { point: [21.6, 17.4], halfWidth: 3.4, height: 9, turn: -0.4 },
  { point: [22.4, 9], halfWidth: 3, height: 7.4, turn: -0.5 },
  { point: [27.6, 3.6], halfWidth: 3, height: 6.2, turn: -0.5 },
];
const SLAB = 4.8;

export const factorialTownPlan: RegionPlan = {
  look: {
    ground: {
      base: [0x8f8d92, 0x888690],
      speck: 0x9d9a9b,
      edge: 0x605d69,
      path: [0xefd6a2, 0xe7cb93],
      pathEdge: 0x6f6a72,
      tuft: [0x8f9456, 0x717645, 0xa8aa6c],
    },
    rock: {
      top: [0xa7a39b, 0x9c9891],
      rim: 0xb9b5ab,
      side: [0x807d7e, 0x777477, 0x6b686e],
      deep: 0x524f59,
      bands: [],
    },
  },
  relief: 0.22,
  sideRise: 0.02,
  tufts: 12,
  pebbles: 9,
  clearings: [
    { from: [9, 13.2], to: [15, 15], radius: 3.2, lift: 0.05 },
    { from: [-13, 6.6], to: [-7.4, 8.6], radius: 1.6, lift: 0.05 },
    { from: [-11.6, 14.6], to: [-7.4, 14.2], radius: 2.2, lift: 0.05 },
  ],
  paintGround: ({ x, along }) => {
    const isJoint = [x + along * 0.02, along].some(
      (value) => Math.abs(value / SLAB - Math.round(value / SLAB)) < 0.0135,
    );
    return isJoint ? 0x7a7883 : undefined;
  },
  buildTerrain: () => [],
  buildScenery: (site) => {
    const { drop, getSpot, origin } = site;
    const factory = { at: getSpot(FACTORY.point), turn: FACTORY.turn };
    const conveyor = { at: getSpot(CONVEYOR.point), turn: CONVEYOR.turn };
    const tank = { at: getSpot(TANK.point), turn: TANK.turn };
    const inFactory = createPlacePoint(factory);
    const inTank = createPlacePoint(tank);
    const vent = inTank(tankShape.vent);
    const gears = { at: getSpot(GEARS.point), turn: GEARS.turn };
    const inGears = createPlacePoint(gears);
    const gearFacing = [Math.sin(GEARS.turn), 0, Math.cos(GEARS.turn)] as const;
    const tower = { at: getSpot(TOWER.point), turn: TOWER.turn };
    const [, gantryFloor] = getSpot([0, GANTRY]);
    const gantryZ = -GANTRY - origin;
    return {
      parts: [
        ...fadeSplatParts(placeSplatParts({ parts: buildFactoryParts(), ...factory })),
        ...placeSplatParts({ parts: buildConveyorParts(), ...conveyor }),
        ...placeSplatParts({ parts: buildTankParts(), ...tank }),
        ...BLOCKS.flatMap(({ point, halfWidth, height, turn }, seed) =>
          placeSplatParts({
            parts: buildBlockParts({ halfWidth, height, spacing: 0.18, seed }),
            turn,
            at: drop(point),
          }),
        ),
        ...fadeSplatParts(placeSplatParts({ parts: buildControlTowerParts(), ...tower })),
        ...placeSplatParts({ parts: buildSewerParts(), turn: SEWER.turn, at: getSpot(SEWER.point) }),
        ...placeSplatParts({
          parts: [
            ...buildGearParts({
              wheel: BIG_GEAR,
              centre: BIG_GEAR_CENTRE,
              bone: factorialTownBones.bigGear,
              spacing: 0.044,
            }),
            ...buildGearParts({
              wheel: SMALL_GEAR,
              centre: SMALL_GEAR_CENTRE,
              bone: factorialTownBones.smallGear,
              spacing: 0.042,
            }),
            {
              shape: joinSdfShapes([
                createSdfBox({ centre: [0.5, 1.2, -0.42], half: [1.25, 1.4, 0.2] }),
                createSdfBox({ centre: [0.5, 0.05, -0.1], half: [1.5, 0.14, 0.6] }),
              ]),
              paint: factorialPalette.tank[1],
              spacing: 0.05,
            },
          ],
          ...gears,
        }),
        ...fadeSplatParts(
          [0, 0.75].flatMap((beside) =>
            buildPipeParts({
              points: [
                [-9.6, gantryFloor + 3.6, gantryZ - beside],
                [-7.4, gantryFloor + GANTRY_HEIGHT + beside, gantryZ - beside],
                [-1.2, gantryFloor + GANTRY_HEIGHT + beside, gantryZ - beside],
                [7.6, gantryFloor + GANTRY_HEIGHT + beside, gantryZ - beside],
              ],
              radius: 0.32,
              tones: beside > 0 ? factorialPalette.pipe : [0x8f95a5, 0x6d7384, 0xb4b9c6],
            }),
          ),
        ),
        ...placeSplatParts({
          parts: buildVendingMachineParts({ color: digitalPalette.signal.red, shade: 0xa92a36 }),
          turn: -0.28,
          at: drop([6.4, 11.4]),
        }),
        ...placeSplatParts({ parts: buildBarrierParts({ length: 2.2 }), turn: -0.2, at: drop([12.4, 5]) }),
        ...placeSplatParts({
          parts: buildRoadSignParts({ height: 2.4, face: SignFace.DANGER.value }),
          turn: -0.15,
          at: drop([6.3, 5.2]),
        }),
        ...placeSplatParts({ parts: buildTrafficConeParts(), turn: 0.4, at: drop([-6.4, 5.4]) }),
        ...placeSplatParts({ parts: buildTrafficConeParts(), turn: 0, at: drop([-7.4, 4.9]) }),
      ],
      lamps: [
        { position: inFactory([-3.3, 2.2, 4.2]), reach: 5.6 },
        { position: inFactory([-0.4, 3.4, 4]), reach: 5 },
        { position: createPlacePoint({ at: getSpot(SEWER.point), turn: SEWER.turn })([0.3, 0.9, 1.6]), reach: 3.4 },
      ],
      motes: [
        ...factoryShape.stacks.map(([x, height, z]) => {
          const top = inFactory([x, height, z]);
          return {
            kind: SplatKind.RISE.value,
            count: 34,
            low: [top[0] - 0.35, top[1], top[2] - 0.35] as const,
            high: [top[0] + 0.35, top[1] + 0.2, top[2] + 0.35] as const,
            color: factorialPalette.smoke,
            size: 0.62,
            amount: 5,
            bone: SplatBone.FADE.value,
          };
        }),
        {
          kind: SplatKind.RISE.value,
          count: 30,
          low: [vent[0] - 0.2, vent[1] + 0.1, vent[2] - 0.2],
          high: [vent[0] + 0.2, vent[1] + 0.3, vent[2] + 0.2],
          color: 0xf4efe6,
          size: 0.3,
          amount: 2.4,
        },
        {
          kind: SplatKind.WANDER.value,
          count: 30,
          low: [-14, 1.6, -origin - 21],
          high: [14, 6, -origin],
          color: 0xffc27a,
          size: 0.08,
          amount: 1.6,
        },
      ],
      motions: [
        {
          kind: SplatMotionKind.SPIN.value,
          bone: factorialTownBones.radar,
          axis: [0, 1, 0],
          pivot: createPlacePoint(tower)(controlTowerShape.radar),
          speed: 0.9,
        },
        {
          kind: SplatMotionKind.SPIN.value,
          bone: factorialTownBones.bigGear,
          axis: gearFacing,
          pivot: inGears(BIG_GEAR_CENTRE),
          speed: 0.5,
        },
        {
          kind: SplatMotionKind.SPIN.value,
          bone: factorialTownBones.smallGear,
          axis: gearFacing,
          pivot: inGears(SMALL_GEAR_CENTRE),
          speed: -0.75,
        },
        {
          kind: SplatMotionKind.SPIN.value,
          bone: factorialTownBones.fan,
          axis: [Math.sin(FACTORY.turn), 0, Math.cos(FACTORY.turn)],
          pivot: inFactory(factoryShape.fan),
          speed: 1.9,
        },
        {
          kind: SplatMotionKind.SLIDE.value,
          bone: factorialTownBones.boxes,
          along: [Math.cos(CONVEYOR.turn), 0, -Math.sin(CONVEYOR.turn)],
          keys: [
            { at: 0, value: 0 },
            { at: 0.9, value: 0 },
            { at: 2.6, value: conveyorShape.step },
            { at: 2.601, value: 0 },
          ],
        },
        {
          kind: SplatMotionKind.SWING.value,
          bone: factorialTownBones.valve,
          axis: [Math.sin(TANK.turn), 0, Math.cos(TANK.turn)],
          pivot: inTank(tankShape.valve),
          angle: 1.4,
          speed: 0.5,
        },
      ],
      fade: {
        distance: origin + FACTORY.point[1],
        clearAt: 19.5,
        solidAt: 23.5,
        movingBones: [factorialTownBones.radar, factorialTownBones.fan],
      },
    };
  },
};
