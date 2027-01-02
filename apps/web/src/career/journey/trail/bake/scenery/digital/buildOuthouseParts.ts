import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

export function buildOuthouseParts(): SplatPart[] {
  const roof = createSdfBox({ centre: [0, 2.32, 0.05], half: [0.92, 0.08, 0.95] });
  return [
    {
      shape: createSdfBox({ centre: [0, 1.05, 0], half: [0.72, 1.2, 0.72] }),
      paint: ({ position: [x, y], normal }) => {
        if (normal[2] > 0.6 && Math.abs(x) < 0.48 && y < 1.85) {
          const isHeart =
            Math.hypot(Math.abs(x) - 0.08, y - 1.5) < 0.11 || (y < 1.5 && y > 1.32 && Math.abs(x) < y - 1.32);
          return isHeart
            ? digitalPalette.dark[1]
            : Math.abs(x) > 0.42
              ? digitalPalette.enamel[2]
              : digitalPalette.data[2];
        }
        return Math.abs(x * 3 - Math.round(x * 3)) < 0.1 ? digitalPalette.enamel[2] : digitalPalette.enamel[1];
      },
      spacing: 0.046,
    },
    {
      shape: turnSdfShape({ shape: roof, axis: "x", angle: 0.16, pivot: [0, 2.32, 0] }),
      paint: digitalPalette.signal.red,
      spacing: 0.048,
    },
  ];
}
