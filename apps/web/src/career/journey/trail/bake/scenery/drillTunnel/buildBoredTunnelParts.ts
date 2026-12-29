import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { carveSdfShape } from "@/career/journey/trail/bake/sdf/carveSdfShape";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { SplatPainter, SplatPart, SurfacePoint } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

const GROOVES = 3;
const GROOVE_PITCH = 2.6;
const COLLAR = 0.62;
const COLLAR_FACE = 0.42;
const LIP = 0.02;
const STRIPES = 13;

type Params = { radius: number; depth: number; paintRock: SplatPainter; isMolten?: boolean };

export function buildBoredTunnelParts({ radius, depth, paintRock, isMolten = false }: Params): SplatPart[] {
  const middle = radius * 0.86;
  const outer = radius + COLLAR;
  const reach = outer + 0.9;

  function getGroove(x: number, y: number, z: number): number {
    const turn = (Math.atan2(y - middle, x) / (Math.PI * 2)) * GROOVES + z * GROOVE_PITCH * 0.5;
    return Math.abs(turn - Math.floor(turn) - 0.5) * 2;
  }

  function getAcross(x: number, y: number): number {
    return Math.hypot(x, y - middle);
  }

  const bore: SdfShape = {
    measure: (x, y, z) => Math.max(getAcross(x, y) - radius - 0.17 * getGroove(x, y, z), -depth - z, z - 2) * 0.75,
    bounds: { low: [-reach, middle - reach, -depth], high: [reach, middle + reach, 2] },
  };
  return [
    {
      shape: carveSdfShape({
        body: roughenSdfShape({
          shape: createSdfEllipsoid({
            centre: [0, middle * 0.7, -depth * 0.56],
            radii: [outer + 0.75, outer + 1.05, depth * 0.72],
          }),
          depth: 0.3,
          frequency: 0.75,
        }),
        hole: bore,
      }),
      paint: (point) => {
        const [x, y, z] = point.position;
        if (getAcross(x, y) > radius + 0.24) {
          return paintRock(point);
        }
        if (isMolten && z < -depth * 0.45 && point.normal[1] > -0.2) {
          return 0xa8482f;
        }
        return getGroove(x, y, z) < 0.42 ? 0x2b1d30 : 0x4d3242;
      },
      spacing: 0.08,
    },
    {
      shape: {
        measure: (x, y, z) =>
          Math.max(Math.abs(getAcross(x, y) - radius - COLLAR / 2) - COLLAR / 2, z - COLLAR_FACE, -0.22 - z),
        bounds: { low: [-outer, middle - outer, -0.25], high: [outer, middle + outer, 0.45] },
      },
      paint: ({ position: [x, y, z] }) => {
        if (z < COLLAR_FACE - LIP) {
          return digitalPalette.dark[2];
        }
        const across = getAcross(x, y) - radius;
        if (across < 0.1 || across > COLLAR - 0.1) {
          return digitalPalette.enamel[2];
        }
        const turn = (Math.atan2(y - middle, x) / (Math.PI * 2)) * STRIPES + across * 0.5;
        return turn - Math.floor(turn) < 0.5 ? propPalette.yellow[0] : digitalPalette.dark[0];
      },
      spacing: 0.044,
    },
    {
      shape: createSdfSphere({ centre: [0, middle + outer + 0.12, 0.15], radius: 0.2 }),
      paint: digitalPalette.signal.amber,
      spacing: 0.042,
      kind: SplatKind.BLINK.value,
      phase: radius,
    },
    ...(isMolten
      ? [
          {
            shape: createSdfEllipsoid({
              centre: [0, middle, -depth + 0.5],
              radii: [radius * 1.05, radius * 1.05, 0.5],
            }),
            paint: ({ position: [x, y] }: SurfacePoint) =>
              getAcross(x, y) < radius * 0.5 ? digitalPalette.lava[1] : digitalPalette.lava[0],
            spacing: 0.08,
            kind: SplatKind.GLOW.value,
          },
        ]
      : [
          {
            shape: createSdfEllipsoid({ centre: [0, middle, -depth + 0.3], radii: [radius * 1.1, radius * 1.1, 0.4] }),
            paint: 0x1a1524,
            spacing: 0.08,
          },
        ]),
  ];
}
