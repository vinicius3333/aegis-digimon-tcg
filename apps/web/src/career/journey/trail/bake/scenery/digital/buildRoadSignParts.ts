import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { SignFace } from "@/career/journey/trail/bake/scenery/digital/SignFace";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const HALF = 0.52;
const HALF_THICK = 0.045;
const LIP = 0.012;
const DIAMOND_FACES: readonly SignFace[] = [SignFace.DANGER.value, SignFace.DRILL.value];

type Params = { height: number; face: SignFace };

type MarkParams = { x: number; y: number; face: SignFace };

function isOnMark({ x, y, face }: MarkParams): boolean {
  if (face === SignFace.DANGER.value) {
    return Math.abs(x) < 0.07 && ((y > -0.08 && y < 0.32) || (y < -0.16 && y > -0.3));
  }
  if (face === SignFace.DRILL.value) {
    const isOnBit = y > -0.4 && y < 0.1 && Math.abs(x) < (y + 0.4) * 0.56 && Math.abs(y + 0.09 - x * 0.35) > 0.035;
    return isOnBit || (y > 0.15 && y < 0.3 && Math.abs(x) < 0.17);
  }
  if (face === SignFace.EGG.value) {
    return (
      Math.hypot(x / (0.25 - y * 0.18), y / 0.34) < 1 && !(Math.abs(y - 0.06 * Math.sign(Math.sin(x * 26))) < 0.045)
    );
  }
  const along = face === SignFace.LEFT.value ? -x : x;
  return along > 0.02 ? Math.abs(y) < 0.34 - along * 0.85 : along > -0.32 && Math.abs(y) < 0.1;
}

export function buildRoadSignParts({ height, face }: Params): SplatPart[] {
  const isDiamond = DIAMOND_FACES.includes(face);
  const centre: TrailVector = [0, height - HALF, 0.1];
  const plate = createSdfBox({ centre, half: [HALF, HALF, HALF_THICK] });
  const [ground, mark] = isDiamond
    ? [propPalette.yellow[0], digitalPalette.dark[0]]
    : [digitalPalette.signal.blue, digitalPalette.enamel[0]];
  return [
    {
      shape: createSdfCylinder({ base: [0, -0.3, 0], height: height + 0.2, radius: 0.06 }),
      paint: digitalPalette.enamel[2],
      spacing: 0.038,
    },
    {
      shape: isDiamond ? turnSdfShape({ shape: plate, axis: "z", angle: Math.PI / 4, pivot: centre }) : plate,
      paint: ({ position }) => {
        if (position[2] < centre[2] + HALF_THICK - LIP) {
          return digitalPalette.enamel[2];
        }
        const x = position[0];
        const y = position[1] - centre[1];
        const reach = isDiamond ? (Math.abs(x) + Math.abs(y)) / Math.SQRT2 : Math.max(Math.abs(x), Math.abs(y));
        if (reach > HALF - 0.07) {
          return mark;
        }
        return isOnMark({ x, y, face }) ? mark : ground;
      },
      spacing: 0.032,
    },
  ];
}
