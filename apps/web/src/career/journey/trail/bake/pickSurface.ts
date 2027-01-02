import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import type { BakedSurface } from "@/career/journey/trail/bake/BakedSurface";
import { keepUsedPoints } from "@/career/journey/trail/bake/keepUsedPoints";

type Params = { surface: BakedSurface; isKept: (splat: BakedSplat) => boolean };

export function pickSurface({ surface: { part, splats, faces, tones }, isKept }: Params): BakedSurface {
  const chosen: number[] = [];
  const chosenTones: number[] = [];
  for (let first = 0; first < faces.length; first += 3) {
    const face = faces.slice(first, first + 3);
    const corners = face.map((index) => splats[index]!);
    const [x, y, z] = [0, 1, 2].map((axis) => corners.reduce((total, { position }) => total + position[axis]!, 0) / 3);
    if (isKept({ ...corners[0]!, position: [x!, y!, z!] })) {
      chosen.push(...face);
      if (tones) {
        chosenTones.push(tones[first / 3]!);
      }
    }
  }
  const used = keepUsedPoints({ points: splats, faces: chosen });
  return { part, splats: used.points, faces: used.faces, tones: tones && chosenTones };
}
