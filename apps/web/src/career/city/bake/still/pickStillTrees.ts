import { type PerspectiveCamera, Vector3 } from "three";
import type { StillBox } from "@/career/city/bake/still/StillBox";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import { SplatModel } from "@/career/journey/trail/splat/SplatModel";

const TRUNK_FOOT = -1;
const SMALLEST_VIEW = 0.05;
const LARGEST_VIEW = 0.7;
const trees: readonly string[] = [
  SplatModel.PINE_TALL.value,
  SplatModel.PINE_WIDE.value,
  SplatModel.PINE_YOUNG.value,
  SplatModel.SNOW_PINE_TALL.value,
  SplatModel.SNOW_PINE_YOUNG.value,
  SplatModel.ACACIA_WIDE.value,
  SplatModel.ACACIA_YOUNG.value,
];

type Params = Pick<SplatCloud, "groups" | "placements"> & { camera: PerspectiveCamera };

export function pickStillTrees({ groups, placements, camera }: Params): StillBox[] {
  return placements
    .filter(({ model }) => trees.includes(model))
    .map(({ model, position: [x, y, z], scale }) => {
      const group = groups.find(({ name }) => name === model)!;
      const reach = Math.max(...[...group.low, ...group.high].filter((_, axis) => axis % 3 !== 1).map(Math.abs));
      const half = reach * scale + 0.1;
      const top = group.high[1] * scale + 0.1;
      const foot = new Vector3(x, y, z).project(camera);
      const tip = new Vector3(x, y + top, z).project(camera);
      return {
        view: Math.abs(tip.y - foot.y) / 2,
        isSeen: foot.z < 1 && tip.z < 1 && Math.abs(tip.x) < 1.02 && tip.y > -1 && foot.y < 1,
        box: {
          origin: [x, y, z],
          turn: 0,
          low: [-half, TRUNK_FOOT, -half],
          high: [half, top, half],
          isModel: true,
        } as StillBox,
      };
    })
    .filter(({ view, isSeen }) => isSeen && view > SMALLEST_VIEW && view < LARGEST_VIEW)
    .sort((a, b) => b.view - a.view)
    .map(({ box }) => box);
}
