import type { Color } from "three";

type Params = { target: Color; value: string };

export function setDisplayColor({ target, value }: Params): void {
  target.set(value).convertLinearToSRGB();
}
