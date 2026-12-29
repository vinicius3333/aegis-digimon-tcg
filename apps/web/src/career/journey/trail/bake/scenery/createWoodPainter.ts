import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import type { SplatPainter } from "@/career/journey/trail/bake/SplatPart";

const ALONG = 0.9;
const ACROSS = 8.5;

export function createWoodPainter(axis: "x" | "y" | "z"): SplatPainter {
  const main = { x: 0, y: 1, z: 2 }[axis];
  return ({ position, normal }) => {
    const [x, y, z] = position.map((value, index) => value * (index === main ? ALONG : ACROSS)) as [
      number,
      number,
      number,
    ];
    const grain = getSplatNoise({ x, y, z });
    if (Math.abs(normal[main]!) > 0.75) {
      return grain > 0.55 ? propPalette.wood[3] : propPalette.wood[2];
    }
    if (grain < 0.17) {
      return propPalette.woodDark[0];
    }
    const patch = getSplatNoise({ x: x * 0.35 + 9, y: y * 0.35, z: z * 0.35 });
    if (normal[1] > 0.6) {
      return grain > 0.6 ? propPalette.wood[3] : propPalette.wood[2];
    }
    if (grain > 0.8) {
      return propPalette.wood[2];
    }
    return patch < 0.42 ? propPalette.wood[1] : propPalette.wood[0];
  };
}
