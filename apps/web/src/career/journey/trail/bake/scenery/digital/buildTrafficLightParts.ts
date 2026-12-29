import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

const LAMPS = ["red", "amber", "green"] as const;

type Params = { height: number; lit: (typeof LAMPS)[number] };

export function buildTrafficLightParts({ height, lit }: Params): SplatPart[] {
  const top = height - 0.42;
  const spots = LAMPS.map((lamp, index) => ({ lamp, y: top - index * 0.42 }));
  return [
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [0, -0.3, -0.1], height: height + 0.2, radius: 0.085 }),
        createSdfCylinder({ base: [0, -0.1, -0.1], height: 0.32, radius: 0.2 }),
      ]),
      paint: ({ position: [, y] }) =>
        y < 1.3 && Math.floor(y / 0.26 + 9) % 2 === 0 ? propPalette.yellow[0] : digitalPalette.dark[2],
      spacing: 0.04,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, top - 0.42, 0.08], half: [0.27, 0.72, 0.17] }),
        ...spots.map(({ y }) => createSdfBox({ centre: [0, y + 0.18, 0.32], half: [0.2, 0.025, 0.13] })),
      ]),
      paint: ({ normal }) => (normal[1] > 0.6 ? digitalPalette.dark[2] : digitalPalette.dark[0]),
      spacing: 0.038,
    },
    ...spots.map(({ lamp, y }): SplatPart => ({
      shape: createSdfEllipsoid({ centre: [0, y, 0.25], radii: [0.15, 0.15, 0.06] }),
      paint: lamp === lit ? digitalPalette.signal[lamp] : digitalPalette.signalOff,
      spacing: 0.034,
      kind: lamp === lit ? SplatKind.BLINK.value : SplatKind.LIT.value,
    })),
  ];
}
