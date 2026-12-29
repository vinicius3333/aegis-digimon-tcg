import { Matrix4, Vector3 } from "three";
import type { StillBox } from "@/career/city/bake/still/StillBox";
import { poseSplatBones } from "@/career/journey/trail/scene/poseSplatBones";
import { SplatBone } from "@/career/journey/trail/splat/SplatBone";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { splatPacking } from "@/career/journey/trail/splat/splatPacking";

const APART = 0.45;
const MARGIN = 0.12;

type MovingBox = StillBox & { isGlowing: boolean };

type Bounds = { low: number[]; high: number[] };

function isNear({ low, high }: Bounds, point: Bounds): boolean {
  return low.every((edge, axis) => point.low[axis]! < high[axis]! + APART && point.high[axis]! > edge - APART);
}

function join(bounds: readonly Bounds[]): Bounds {
  return {
    low: [0, 1, 2].map((axis) => Math.min(...bounds.map(({ low }) => low[axis]!))),
    high: [0, 1, 2].map((axis) => Math.max(...bounds.map(({ high }) => high[axis]!))),
  };
}

export function findMovingBoxes({ place, look, origin, step, count, groups, motions }: SplatCloud): MovingBox[] {
  const surfaces = groups.filter(({ faces }) => faces);
  const bones = Array.from({ length: splatPacking.boneCount }, () => new Matrix4());
  poseSplatBones({ motions, time: 0, bones });
  const spot = new Vector3();
  const objects = new Map<number, Bounds[]>();
  for (let index = 0; index < count; index += 1) {
    const kindAndBone = look[index * 4 + 3]!;
    const bone = kindAndBone % splatPacking.kindStride;
    if (
      bone < SplatBone.FIRST_MOVING.value ||
      !surfaces.some((group) => index >= group.first && index < group.first + group.count)
    ) {
      continue;
    }
    const [x, y, z] = origin.map((edge, axis) => edge + place[index * 4 + axis]! * step) as [number, number, number];
    const at = spot.set(x, y, z).applyMatrix4(bones[bone]!).toArray();
    const point = { low: at, high: at };
    const known = objects.get(kindAndBone) ?? [];
    const near = known.filter((bounds) => isNear(bounds, point));
    objects.set(kindAndBone, [...known.filter((bounds) => !near.includes(bounds)), join([...near, point])]);
  }
  return [...objects].flatMap(([kindAndBone, found]) =>
    found.map(({ low, high }): MovingBox => {
      const [x, y, z] = [0, 1, 2].map((axis) => (low[axis]! + high[axis]!) / 2) as [number, number, number];
      const half = [0, 1, 2].map((axis) => (high[axis]! - low[axis]!) / 2 + MARGIN) as [number, number, number];
      return {
        origin: [x, y, z],
        turn: 0,
        low: [-half[0], -half[1], -half[2]],
        high: half,
        bone: kindAndBone % splatPacking.kindStride,
        isGlowing: Math.floor(kindAndBone / splatPacking.kindStride) === SplatKind.GLOW.value,
      };
    }),
  );
}
