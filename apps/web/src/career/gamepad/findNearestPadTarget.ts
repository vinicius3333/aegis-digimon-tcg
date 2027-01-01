import { getInputTargetBox } from "@/game/input/getInputTargetBox";

type Params = { box: DOMRect; targets: readonly HTMLElement[] };

export function findNearestPadTarget({ box, targets }: Params): HTMLElement | undefined {
  let nearest: { target: HTMLElement; distance: number } | undefined;
  for (const target of targets) {
    const { left, top, width, height } = getInputTargetBox(target);
    const distance = Math.hypot(
      left + width / 2 - box.left - box.width / 2,
      top + height / 2 - box.top - box.height / 2,
    );
    if (!nearest || distance < nearest.distance) {
      nearest = { target, distance };
    }
  }
  return nearest?.target;
}
