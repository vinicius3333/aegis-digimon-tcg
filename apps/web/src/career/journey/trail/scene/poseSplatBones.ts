import { Matrix4, Vector3 } from "three";
import { type SplatMotion, type SplatMotionKey, SplatMotionKind } from "@/career/journey/trail/splat/SplatMotion";

type Params = { motions: readonly SplatMotion[]; time: number; bones: readonly Matrix4[] };

const axis = new Vector3();
const step = new Matrix4();
const shift = new Matrix4();

function readKeys(keys: readonly SplatMotionKey[], time: number): number {
  const moment = time % keys.at(-1)!.at;
  const next = Math.max(
    1,
    keys.findIndex((key) => key.at > moment),
  );
  const from = keys[next - 1]!;
  const to = keys[next]!;
  const amount = (moment - from.at) / (to.at - from.at);
  return from.value + (to.value - from.value) * amount * amount * (3 - 2 * amount);
}

export function poseSplatBones({ motions, time, bones }: Params): void {
  for (const { bone } of motions) {
    bones[bone]!.identity();
  }
  for (const motion of motions) {
    const bone = bones[motion.bone]!;
    if (motion.kind === SplatMotionKind.SLIDE.value) {
      const reach = readKeys(motion.keys, time);
      bone.multiply(step.makeTranslation(motion.along[0] * reach, motion.along[1] * reach, motion.along[2] * reach));
      continue;
    }
    const angle =
      motion.kind === SplatMotionKind.SPIN.value ? time * motion.speed : Math.sin(time * motion.speed) * motion.angle;
    const [x, y, z] = motion.pivot;
    bone
      .multiply(shift.makeTranslation(x, y, z))
      .multiply(step.makeRotationAxis(axis.set(...motion.axis).normalize(), angle))
      .multiply(shift.makeTranslation(-x, -y, -z));
  }
}
