import type { RegionPlan, RegionPoint } from "@/career/journey/trail/bake/region/RegionPlan";
import { buildBoulderParts } from "@/career/journey/trail/bake/scenery/buildBoulderParts";
import { type RockRow, buildRockRow } from "@/career/journey/trail/bake/scenery/buildRockRow";
import { buildScrubParts } from "@/career/journey/trail/bake/scenery/buildScrubParts";
import { createPlacePoint } from "@/career/journey/trail/bake/scenery/createPlacePoint";
import { buildBarrierParts } from "@/career/journey/trail/bake/scenery/digital/buildBarrierParts";
import { buildCircuitPanelParts } from "@/career/journey/trail/bake/scenery/digital/buildCircuitPanelParts";
import { buildDataCubeParts } from "@/career/journey/trail/bake/scenery/digital/buildDataCubeParts";
import { buildGooParts } from "@/career/journey/trail/bake/scenery/digital/buildGooParts";
import { buildPipeParts } from "@/career/journey/trail/bake/scenery/digital/buildPipeParts";
import { buildRoadSignParts } from "@/career/journey/trail/bake/scenery/digital/buildRoadSignParts";
import { buildTrafficConeParts } from "@/career/journey/trail/bake/scenery/digital/buildTrafficConeParts";
import { buildTrafficLightParts } from "@/career/journey/trail/bake/scenery/digital/buildTrafficLightParts";
import { buildVendingMachineParts } from "@/career/journey/trail/bake/scenery/digital/buildVendingMachineParts";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { SignFace } from "@/career/journey/trail/bake/scenery/digital/SignFace";
import { buildArchParts } from "@/career/journey/trail/bake/scenery/drillTunnel/buildArchParts";
import { buildBoredTunnelParts } from "@/career/journey/trail/bake/scenery/drillTunnel/buildBoredTunnelParts";
import { buildRigParts } from "@/career/journey/trail/bake/scenery/drillTunnel/buildRigParts";
import { drillTunnelBones } from "@/career/journey/trail/bake/scenery/drillTunnel/drillTunnelBones";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { SplatMotionKind } from "@/career/journey/trail/splat/SplatMotion";

const ROCK_ROWS: readonly RockRow[] = [
  { from: [-14.4, 6.6], to: [-32, 2.9], base: 0, height: 3.6, depth: 4 },
  { from: [-6.9, 10.6], to: [-8.2, 21.8], base: 0, height: 3.1, depth: 2.6 },
  { from: [-7, 11.6], to: [-13.4, 12.6], base: 4.6, height: 2, depth: 3.4 },
  { from: [-12.6, 10.2], to: [-33, 6.4], base: 2.6, height: 4.4, depth: 4 },
  { from: [-9.6, 12], to: [-10.8, 21.8], base: 2.2, height: 3.9, depth: 3 },
  { from: [-13.4, 14.4], to: [-34, 10.9], base: 5, height: 4.6, depth: 7 },
  { from: [-14, 15.9], to: [-14.4, 21.8], base: 4.6, height: 3.6, depth: 4 },
  { from: [19.4, 8.2], to: [34, 4], base: 0, height: 2.5, depth: 4 },
  { from: [12.4, 11.4], to: [8.6, 21.8], base: 0, height: 2.6, depth: 2.8 },
  { from: [15.4, 13], to: [35, 8], base: 1.6, height: 4, depth: 4.2 },
  { from: [14.6, 14.4], to: [11.6, 21.8], base: 1.8, height: 3.7, depth: 3.4 },
  { from: [18, 17.4], to: [35, 13], base: 4.6, height: 4.4, depth: 7.5 },
  { from: [17.6, 18.8], to: [16, 21.8], base: 4.4, height: 3.4, depth: 6 },
];
const BOULDERS: readonly (readonly [...RegionPoint, size: number])[] = [
  [6.3, 4, 1.7],
  [7.8, 4.8, 1.1],
  [10.4, 4.8, 1.5],
  [-4.9, 16.8, 1.2],
  [6.9, 19.3, 1.3],
  [13.2, 7.6, 1.2],
  [-16.4, 2.6, 1.5],
  [17.6, 4.8, 1.7],
];
const SCRUBS: readonly (readonly [...RegionPoint, size: number])[] = [
  [5.6, 11.8, 0.8],
  [-13.9, 7.8, 1],
  [-7.4, 13.8, 0.8],
  [13.8, 10.2, 0.9],
  [11.6, 15, 0.9],
  [-17.4, 11, 1],
];
const TUNNEL = { point: [-8.9, 9.1], turn: 0.42 } as const;
const SIDE_TUNNEL = { point: [15.3, 6.6], turn: -0.3 } as const;
const RIG = { point: [9.3, 8.6], turn: -0.22 } as const;
const AUGER_X = -1.95;
const ARCH = 15.8;
const CONES: readonly RegionPoint[] = [
  [-5.9, 7.6],
  [6.2, 7.2],
  [6.9, 6.5],
];

export const drillTunnelPlan: RegionPlan = {
  look: {
    ground: {
      base: [0x646991, 0x5d628a],
      speck: 0x777ca3,
      edge: 0x474b70,
      path: [0xf5c288, 0xefb679],
      pathEdge: 0xc08a5c,
      tuft: [0xb09a63, 0x8b7a52, 0xc4ae74],
    },
    rock: {
      top: [0x8087b4, 0x787fab],
      rim: 0x969cc6,
      side: [0x50567f, 0x494f77, 0x40466b],
      deep: 0x31355a,
      bands: [
        { height: 2.1, half: 0.3, tones: [0x9c6f5f, 0xa87a66] },
        { height: 6.4, half: 0.26, tones: [0x7d5f6b, 0x866874] },
      ],
    },
  },
  tufts: 12,
  clearings: [
    { from: [-9.6, 10.4], to: [-8, 4.4], radius: 2.2, lift: 0 },
    { from: [7.2, 8.3], to: [11.2, 8.9], radius: 1.7, lift: 0.04 },
  ],
  buildTerrain: (site) => ROCK_ROWS.flatMap((row) => buildRockRow({ row, site })),
  buildScenery: (site) => {
    const { drop, getSpot, paintRock, random, origin } = site;
    const tunnel = { at: getSpot(TUNNEL.point), turn: TUNNEL.turn };
    const rig = { at: getSpot(RIG.point), turn: RIG.turn };
    const inTunnel = createPlacePoint(tunnel);
    const auger = createPlacePoint(rig)([AUGER_X, 0, 0]);
    const [panelX, panelY, panelZ] = getSpot([17.6, 9.9]);
    const [highX, highY, highZ] = getSpot([8.4, 13.6]);
    const [cubeX, cubeY, cubeZ] = drop([-14.6, 8.2]);
    return {
      parts: [
        ...buildArchParts({ at: [0.3, 0.75, -origin - ARCH], paint: paintRock, random }),
        ...placeSplatParts({
          parts: [
            ...buildBoredTunnelParts({ radius: 2.25, depth: 5, paintRock, isMolten: true }),
            ...buildGooParts({
              tones: digitalPalette.lava,
              crust: [0x3a2836, 0x2d1f2c, 0x4c3440],
              level: 0.02,
              pools: [
                { x: 0, z: -2.2, wide: 1.25, long: 2.6 },
                { x: 0.1, z: 1.2, wide: 1.05, long: 1.9 },
                { x: -0.7, z: 3.4, wide: 1.7, long: 1.15 },
              ],
            }),
          ],
          ...tunnel,
        }),
        ...placeSplatParts({
          parts: buildBoredTunnelParts({ radius: 1.35, depth: 3, paintRock }),
          turn: SIDE_TUNNEL.turn,
          at: getSpot(SIDE_TUNNEL.point),
        }),
        ...placeSplatParts({ parts: buildRigParts(), ...rig }),
        ...BOULDERS.flatMap(([x, along, size]) =>
          buildBoulderParts({ at: drop([x, along]), size, paint: paintRock, random }),
        ),
        ...SCRUBS.flatMap(([x, along, size]) =>
          buildScrubParts({
            at: drop([x, along]),
            size,
            stems: 10,
            tones: propPalette.scrub,
            thickness: 0.042,
            isForked: true,
            random,
          }),
        ),
        ...placeSplatParts({ parts: buildBarrierParts({ length: 2.3 }), turn: 0.2, at: drop([-7.4, 3.1]) }),
        ...placeSplatParts({ parts: buildBarrierParts({ length: 2.3 }), turn: -0.3, at: drop([12.4, 5.6]) }),
        ...placeSplatParts({
          parts: buildRoadSignParts({ height: 2.5, face: SignFace.DRILL.value }),
          turn: -0.12,
          at: drop([6.5, 4.6]),
        }),
        ...placeSplatParts({
          parts: buildRoadSignParts({ height: 2.4, face: SignFace.DANGER.value }),
          turn: 0.2,
          at: drop([-11.4, 5.2]),
        }),
        ...placeSplatParts({
          parts: buildTrafficLightParts({ height: 3.1, lit: "red" }),
          turn: 0.1,
          at: drop([-6.1, 13.6]),
        }),
        ...placeSplatParts({
          parts: buildVendingMachineParts({ color: digitalPalette.signal.red, shade: 0xa92a36 }),
          turn: -0.3,
          at: drop([13.7, 11.9]),
        }),
        ...CONES.flatMap((point) => placeSplatParts({ parts: buildTrafficConeParts(), turn: 0.3, at: drop(point) })),
        ...placeSplatParts({
          parts: buildCircuitPanelParts({ halfWidth: 1.5, halfHeight: 1.05 }),
          turn: -0.25,
          at: [panelX, panelY + 2.7, panelZ],
        }),
        ...[0, 0.95].flatMap((beside) =>
          buildPipeParts({
            points: [
              inTunnel([-4.6 - beside, -0.3, -0.3]),
              inTunnel([-4.6 - beside, 3.4 + beside, -0.5]),
              inTunnel([-4.2 - beside, 5.4 + beside * 0.6, -2.4]),
            ],
            radius: 0.34,
            tones: [digitalPalette.enamel[2], digitalPalette.dark[2], digitalPalette.enamel[1]],
          }),
        ),
        ...buildDataCubeParts({
          at: [cubeX, cubeY + 2.2, cubeZ],
          size: 1,
          turn: 0.5,
          tones: digitalPalette.data,
          bone: drillTunnelBones.data,
        }),
        ...buildDataCubeParts({
          at: [highX, highY + 6.2, highZ],
          size: 0.8,
          turn: 1.1,
          tones: digitalPalette.data,
          bone: drillTunnelBones.data,
        }),
      ],
      lamps: [
        { position: inTunnel([0, 1.3, 1.4]), reach: 5.6 },
        { position: inTunnel([-0.6, 1.2, 3.6]), reach: 4.8 },
        { position: [rig.at[0] + 1, rig.at[1] + 2.1, rig.at[2] + 2], reach: 4.6 },
      ],
      motes: [
        {
          kind: SplatKind.WANDER.value,
          count: 40,
          low: [-15, 1.4, -origin - 21],
          high: [15, 7.5, -origin],
          color: 0xffdca8,
          size: 0.09,
          amount: 1.4,
        },
        {
          kind: SplatKind.RISE.value,
          count: 26,
          low: inTunnel([-1.6, 0.2, 0.4]),
          high: inTunnel([1.4, 1.2, 3.8]),
          color: 0xffa23c,
          size: 0.1,
          amount: 3.2,
        },
        {
          kind: SplatKind.RISE.value,
          count: 26,
          low: [auger[0] - 0.8, auger[1] - 0.1, auger[2] - 0.5],
          high: [auger[0] + 0.8, auger[1] + 0.2, auger[2] + 0.5],
          color: 0x8a8eb6,
          size: 0.17,
          amount: 1.3,
        },
      ],
      motions: [
        {
          kind: SplatMotionKind.SLIDE.value,
          bone: drillTunnelBones.auger,
          along: [0, 1, 0],
          keys: [
            { at: 0, value: 0 },
            { at: 4.6, value: -0.34 },
            { at: 5.6, value: 0.3 },
            { at: 6.6, value: 0 },
          ],
        },
        {
          kind: SplatMotionKind.SPIN.value,
          bone: drillTunnelBones.auger,
          axis: [0, 1, 0],
          pivot: auger,
          speed: -2.6,
        },
        {
          kind: SplatMotionKind.SLIDE.value,
          bone: drillTunnelBones.data,
          along: [0, 1, 0],
          keys: [
            { at: 0, value: -0.25 },
            { at: 2.8, value: 0.3 },
            { at: 5.6, value: -0.25 },
          ],
        },
      ],
      fade: { distance: origin + ARCH, clearAt: 21, solidAt: 26 },
    };
  },
};
