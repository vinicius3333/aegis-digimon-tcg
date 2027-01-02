import { CardFinish, type CardFinishEntry } from "@/design/webglCard/CardFinish";

export function hasCardSuspense(finish: CardFinishEntry): boolean {
  return finish.shaderIndex >= CardFinish.STARLIGHT.shaderIndex;
}
