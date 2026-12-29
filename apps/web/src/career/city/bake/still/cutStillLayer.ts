const SOLID = 90;
const NOISE = 6;

export type StillPixels = { data: Uint8ClampedArray; width: number; height: number };

export type CutLayer = StillPixels & { x: number; y: number };

type Params = { whole: StillPixels; painted: StillPixels };

export function cutStillLayer({ whole, painted }: Params): CutLayer | undefined {
  const { width, height } = whole;
  const alphas = new Uint8ClampedArray(width * height);
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let pixel = 0; pixel < alphas.length; pixel += 1) {
    const at = pixel * 4;
    const change = Math.max(
      Math.abs(whole.data[at]! - painted.data[at]!),
      Math.abs(whole.data[at + 1]! - painted.data[at + 1]!),
      Math.abs(whole.data[at + 2]! - painted.data[at + 2]!),
    );
    if (change > NOISE) {
      const x = pixel % width;
      const y = Math.floor(pixel / width);
      alphas[pixel] = ((change - NOISE) / (SOLID - NOISE)) * 255;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < 0) {
    return undefined;
  }
  const size = { width: right - left + 1, height: bottom - top + 1 };
  const data = new Uint8ClampedArray(size.width * size.height * 4);
  for (let y = 0; y < size.height; y += 1) {
    for (let x = 0; x < size.width; x += 1) {
      const from = (y + top) * width + x + left;
      const to = (y * size.width + x) * 4;
      data.set(whole.data.subarray(from * 4, from * 4 + 3), to);
      data[to + 3] = alphas[from]!;
    }
  }
  return { data, ...size, x: left, y: top };
}
