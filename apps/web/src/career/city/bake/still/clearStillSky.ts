import type { StillPixels } from "@/career/city/bake/still/cutStillLayer";

const HAZE_KEPT = 0.5;

type Params = { picture: StillPixels; onGreen: StillPixels; onPink: StillPixels };

export function clearStillSky({ picture, onGreen, onPink }: Params): number {
  const { data, width } = picture;
  let skyHeight = 0;
  for (let at = 0; at < data.length; at += 4) {
    const seen =
      (Math.abs(onGreen.data[at]! - onPink.data[at]!) +
        Math.abs(onGreen.data[at + 1]! - onPink.data[at + 1]!) +
        Math.abs(onGreen.data[at + 2]! - onPink.data[at + 2]!)) /
      765;
    const alpha = Math.min(1, (1 - seen) / HAZE_KEPT);
    data[at + 3] = alpha * 255;
    if (alpha < 0.98) {
      skyHeight = Math.floor(at / 4 / width) + 1;
    }
  }
  return skyHeight;
}
