import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { canyonPalette } from "@/career/journey/trail/bake/scenery/greatCanyon/canyonPalette";
import { isOnCrack } from "@/career/journey/trail/bake/scenery/isOnCrack";
import { blendSdfShapes } from "@/career/journey/trail/bake/sdf/blendSdfShapes";
import { carveSdfShape } from "@/career/journey/trail/bake/sdf/carveSdfShape";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const SKULL_Y = 4.7;
const POSTS = 5;

function mirror(point: TrailVector): readonly [TrailVector, TrailVector] {
  return [point, [-point[0], point[1], point[2]]];
}

export function buildSkullGateParts(): SplatPart[] {
  const face = blendSdfShapes({
    shapes: [
      createSdfEllipsoid({ centre: [0, SKULL_Y + 0.65, -0.3], radii: [2.35, 2, 1.7] }),
      createSdfBox({ centre: [0, SKULL_Y - 0.75, 0.1], half: [1.45, 0.75, 1.15], rounding: 0.35 }),
      ...mirror([1.62, SKULL_Y - 0.3, 0.35]).map((centre) => createSdfSphere({ centre, radius: 0.62 })),
      ...mirror([0.95, SKULL_Y + 0.95, 1.1]).map((centre) => createSdfEllipsoid({ centre, radii: [0.95, 0.24, 0.42] })),
    ],
    softness: 0.35,
  });
  const sockets = joinSdfShapes([
    ...mirror([0.88, SKULL_Y + 0.3, 1.45]).map((centre) => createSdfEllipsoid({ centre, radii: [0.62, 0.5, 0.85] })),
    createSdfEllipsoid({ centre: [0, SKULL_Y - 0.35, 1.5], radii: [0.24, 0.34, 0.7] }),
  ]);
  const horns = mirror([1.75, SKULL_Y + 1.5, -0.2]).flatMap(([x, y, z]) => {
    const side = Math.sign(x);
    const elbow: TrailVector = [x + side * 1.2, y + 0.55, z];
    return [
      createSdfCapsule({ from: [x, y, z], to: elbow, radius: 0.48, endRadius: 0.32 }),
      createSdfCapsule({ from: elbow, to: [elbow[0] + side * 0.35, y + 2, z], radius: 0.32, endRadius: 0.05 }),
    ];
  });
  const teeth = Array.from({ length: 6 }, (_, index) =>
    createSdfCylinder({
      base: [(index - 2.5) * 0.46, SKULL_Y - 2.1 - (index % 5 === 0 ? 0.35 : 0), 0.75],
      height: 0.85 + (index % 5 === 0 ? 0.35 : 0),
      radius: 0.06,
      topRadius: 0.22,
    }),
  );
  const posts = [-1, 1].flatMap((side) =>
    Array.from({ length: POSTS }, (_, index) => {
      const x = side * (2.15 + index * 0.62);
      const height = 2.7 + Math.sin(index * 2.3 + side) * 0.3 - index * 0.06;
      return { x, z: -0.1 - index * 0.13, height };
    }),
  );
  return [
    {
      shape: carveSdfShape({ body: face, hole: sockets }),
      paint: ({ position: [x, y, z], normal }) => {
        if (sockets.measure(x, y, z) < 0.05) {
          return 0x3a2028;
        }
        if (isOnCrack({ position: [x, y, z], frequency: [0.9, 0.7, 0.9], width: 0.012 })) {
          return canyonPalette.bone[2];
        }
        return normal[1] > 0.35 ? canyonPalette.bone[0] : canyonPalette.bone[1];
      },
      spacing: 0.058,
    },
    {
      shape: joinSdfShapes(
        mirror([0.88, SKULL_Y + 0.28, 0.98]).map((centre) => createSdfSphere({ centre, radius: 0.24 })),
      ),
      paint: 0xff4a35,
      spacing: 0.042,
      kind: SplatKind.BLINK.value,
    },
    {
      shape: joinSdfShapes([...horns, ...teeth]),
      paint: ({ position: [x, y] }) =>
        Math.abs(x) > 1.6 && Math.abs(y * 2.2 - Math.round(y * 2.2)) < 0.12
          ? canyonPalette.bone[2]
          : canyonPalette.bone[0],
      spacing: 0.05,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [-1.85, 1.6, 0], half: [0.3, 2.1, 0.5] }),
        createSdfBox({ centre: [1.85, 1.6, 0], half: [0.3, 2.1, 0.5] }),
      ]),
      paint: ({ position: [x, y, z], normal }) => {
        const brace = (y * 0.9 + (Math.abs(normal[0]) > 0.6 ? z : x)) * 1.1;
        return Math.abs(brace - Math.round(brace)) < 0.12 ? canyonPalette.rust[2] : canyonPalette.rust[0];
      },
      spacing: 0.052,
    },
    {
      shape: createSdfBox({ centre: [0, 1.5, -0.55], half: [1.6, 1.9, 0.3] }),
      paint: ({ position: [x, y] }) =>
        Math.abs(x * 1.9 - Math.round(x * 1.9)) < 0.13 || Math.abs(y * 1.3 - Math.round(y * 1.3)) < 0.08
          ? canyonPalette.rust[1]
          : 0x2a1a22,
      spacing: 0.055,
    },
    {
      shape: joinSdfShapes(
        posts.flatMap(({ x, z, height }) => [
          createSdfCylinder({ base: [x, -0.5, z], height: height + 0.5, radius: 0.3 }),
          createSdfCylinder({ base: [x, height - 0.06, z], height: 0.78, radius: 0.36, topRadius: 0.02 }),
        ]),
      ),
      paint: ({ position: [x, y] }) => {
        const { height } = posts.reduce((nearest, post) =>
          Math.abs(post.x - x) < Math.abs(nearest.x - x) ? post : nearest,
        );
        if (y > height - 0.04) {
          return canyonPalette.sheet[2];
        }
        return y > height - 0.4 ? canyonPalette.rust[2] : canyonPalette.sheet[0];
      },
      spacing: 0.055,
    },
    {
      shape: joinSdfShapes(
        [-1, 1].map((side) =>
          turnSdfShape({
            shape: createSdfBox({ centre: [side * 3.45, 1, 0.24], half: [1.22, 0.8, 0.06] }),
            axis: "z",
            angle: side * 0.09,
            pivot: [side * 3.45, 1, 0],
          }),
        ),
      ),
      paint: ({ position: [x, y] }) => {
        const ridge = x * 4.2 - Math.floor(x * 4.2);
        const patch = getSplatNoise({ x: x * 1.3, y: y * 1.3, z: 4 });
        return patch > 0.66 ? canyonPalette.rust[0] : ridge < 0.4 ? canyonPalette.sheet[1] : canyonPalette.sheet[2];
      },
      spacing: 0.05,
    },
  ];
}
