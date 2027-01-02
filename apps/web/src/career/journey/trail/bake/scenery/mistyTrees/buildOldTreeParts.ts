import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { isOnCrack } from "@/career/journey/trail/bake/scenery/isOnCrack";
import { mistyPalette } from "@/career/journey/trail/bake/scenery/mistyTrees/mistyPalette";
import { blendSdfShapes } from "@/career/journey/trail/bake/sdf/blendSdfShapes";
import { carveSdfShape } from "@/career/journey/trail/bake/sdf/carveSdfShape";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import type { SplatPart, SurfacePoint } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const ROOTS = 7;
const CROWNS = [
  { x: 0, y: 1, z: 0, size: 1 },
  { x: -0.86, y: 0.86, z: 0.2, size: 0.74 },
  { x: 0.9, y: 0.84, z: 0.05, size: 0.72 },
  { x: 0.15, y: 0.82, z: 0.75, size: 0.6 },
] as const;
const SWAY = 0.006;
const TWIST = 0.55;

type Params = {
  height: number;
  radius: number;
  crown: number;
  lean: number;
  phase: number;
  spacing: number;
  isHollow?: boolean;
  hasFace?: boolean;
};

function paintBark({ position, normal }: SurfacePoint): number {
  const [x, y, z] = position;
  const patch = getSplatNoise({ x: x * 0.8, y: y * 0.5, z: z * 0.8 });
  if (normal[1] > 0.35 && patch > 0.36) {
    return patch > 0.6 ? mistyPalette.moss[0] : mistyPalette.moss[1];
  }
  const cosine = Math.cos(y * TWIST);
  const sine = Math.sin(y * TWIST);
  const wound: TrailVector = [x * cosine - z * sine, y, x * sine + z * cosine];
  if (isOnCrack({ position: wound, frequency: [1.3, 0.12, 1.3], width: 0.036 })) {
    return mistyPalette.barkDeep;
  }
  return patch > 0.6 ? mistyPalette.bark[2] : patch < 0.34 ? mistyPalette.bark[1] : mistyPalette.bark[0];
}

export function buildOldTreeParts({
  height,
  radius,
  crown,
  lean,
  phase,
  spacing,
  isHollow = false,
  hasFace = false,
}: Params): SplatPart[] {
  const fork: TrailVector = [lean * 0.6, height * 0.6, 0];
  const bend: TrailVector = [-lean * 0.35 - radius * 0.3, height * 0.32, 0];
  const eyeLevel = isHollow ? radius * 2.1 : height * 0.34;
  const climb = Math.max(0, eyeLevel - bend[1]) / (fork[1] - bend[1]);
  const eyeCentre = eyeLevel < bend[1] ? (bend[0] * eyeLevel) / bend[1] : bend[0] + (fork[0] - bend[0]) * climb;
  const girth = radius * (0.84 - 0.2 * climb);
  const eyes = [-1, 1].map((side) => ({
    side,
    centre: [eyeCentre + side * girth * 0.46, eyeLevel, girth * 0.82] as TrailVector,
  }));
  const crowns = CROWNS.map(({ x, y, z, size }) => ({
    centre: [lean + x * crown, height * y, z * crown] as TrailVector,
    reach: crown * size,
  }));
  const roots = Array.from({ length: ROOTS }, (_, index) => {
    const turn = (index / ROOTS) * Math.PI * 2 + phase;
    const reach = radius * (1.9 + 0.5 * Math.sin(index * 2.4 + phase));
    return createSdfCapsule({
      from: [Math.cos(turn) * radius * 0.5, radius * 0.75, Math.sin(turn) * radius * 0.5],
      to: [Math.cos(turn) * reach, -0.12, Math.sin(turn) * reach],
      radius: radius * 0.34,
      endRadius: radius * 0.12,
    });
  });
  const trunk = roughenSdfShape({
    shape: blendSdfShapes({
      shapes: [
        createSdfCapsule({ from: [0, -0.3, 0], to: bend, radius, endRadius: radius * 0.8 }),
        createSdfCapsule({ from: bend, to: fork, radius: radius * 0.8, endRadius: radius * 0.6 }),
        ...(hasFace
          ? [
              ...eyes.map(({ side, centre: [x, y, z] }) =>
                createSdfCapsule({
                  from: [x - side * radius * 0.24, y + radius * 0.24, z + radius * 0.1],
                  to: [x + side * radius * 0.34, y + radius * 0.5, z - radius * 0.04],
                  radius: radius * 0.15,
                  endRadius: radius * 0.08,
                }),
              ),
              createSdfCapsule({
                from: [eyeCentre, eyeLevel, girth * 0.9],
                to: [eyeCentre + radius * 0.05, eyeLevel - radius * 0.5, girth * 1.12],
                radius: radius * 0.13,
                endRadius: radius * 0.2,
              }),
            ]
          : []),
        ...roots,
        ...crowns.map(({ centre }) =>
          createSdfCapsule({ from: fork, to: centre, radius: radius * 0.42, endRadius: radius * 0.16 }),
        ),
      ],
      softness: radius * 0.4,
    }),
    depth: radius * 0.05,
    frequency: 1.4,
  });
  const mouth = isHollow
    ? createSdfEllipsoid({
        centre: [0, radius * 0.62, radius * 0.75],
        radii: [radius * 0.6, radius * 0.72, radius * 0.95],
      })
    : createSdfEllipsoid({
        centre: [eyeCentre, eyeLevel - radius * 1.05, radius * 0.8],
        radii: [radius * 0.44, radius * 0.2, radius * 0.5],
      });
  const sockets = joinSdfShapes(
    eyes.map(({ centre }) => createSdfEllipsoid({ centre, radii: [radius * 0.27, radius * 0.24, radius * 0.42] })),
  );
  const hollows = hasFace ? joinSdfShapes([mouth, sockets]) : mouth;
  const [body, , light, under] = mistyPalette.foliage;
  return [
    {
      shape: isHollow || hasFace ? carveSdfShape({ body: trunk, hole: hollows }) : trunk,
      paint: (point) => {
        if (isHollow && Math.abs(mouth.measure(...point.position)) < 0.05) {
          return point.position[1] < radius * 0.8 ? mistyPalette.hollow[0] : mistyPalette.hollow[1];
        }
        if (hasFace && Math.abs(hollows.measure(...point.position)) < 0.05) {
          return mistyPalette.barkDeep;
        }
        return paintBark(point);
      },
      spacing,
    },
    ...(hasFace
      ? [
          {
            shape: joinSdfShapes(
              eyes.map(({ centre: [x, y, z] }) =>
                createSdfSphere({ centre: [x, y - radius * 0.02, z + radius * 0.06], radius: radius * 0.1 }),
              ),
            ),
            paint: mistyPalette.hollow[0],
            spacing: 0.045,
            kind: SplatKind.GLOW.value,
          },
        ]
      : []),
    ...crowns.map(({ centre, reach }, index): SplatPart => ({
      shape: roughenSdfShape({
        shape: joinSdfShapes([
          createSdfEllipsoid({ centre, radii: [reach, reach * 0.52, reach * 0.92] }),
          createSdfEllipsoid({
            centre: [centre[0] + reach * 0.3, centre[1] + reach * 0.3, centre[2]],
            radii: [reach * 0.62, reach * 0.42, reach * 0.62],
          }),
        ]),
        depth: 0.22,
        frequency: 1.15,
      }),
      paint: ({ position: [x, y, z], normal }) => {
        if (normal[1] < -0.25) {
          return under;
        }
        const noise = getSplatNoise({ x: x * 1.1, y: y * 1.1 + index, z: z * 1.1 });
        return noise > 0.62 && normal[1] > 0.4 ? light : body;
      },
      spacing: spacing * 1.3,
      sway: (position) => SWAY * Math.max(0, position[1]),
      phase: phase + index,
    })),
  ];
}
