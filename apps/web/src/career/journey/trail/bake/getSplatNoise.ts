type Params = { x: number; y: number; z: number };

function hashCorner(x: number, y: number, z: number): number {
  let mixed = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
  return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
}

function easeCell(value: number): number {
  return value * value * (3 - 2 * value);
}

function mixValues(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

export function getSplatNoise({ x, y, z }: Params): number {
  const cellX = Math.floor(x);
  const cellY = Math.floor(y);
  const cellZ = Math.floor(z);
  const blendX = easeCell(x - cellX);
  const blendY = easeCell(y - cellY);
  const blendZ = easeCell(z - cellZ);
  const near = mixValues(
    mixValues(hashCorner(cellX, cellY, cellZ), hashCorner(cellX + 1, cellY, cellZ), blendX),
    mixValues(hashCorner(cellX, cellY + 1, cellZ), hashCorner(cellX + 1, cellY + 1, cellZ), blendX),
    blendY,
  );
  const far = mixValues(
    mixValues(hashCorner(cellX, cellY, cellZ + 1), hashCorner(cellX + 1, cellY, cellZ + 1), blendX),
    mixValues(hashCorner(cellX, cellY + 1, cellZ + 1), hashCorner(cellX + 1, cellY + 1, cellZ + 1), blendX),
    blendY,
  );
  return mixValues(near, far, blendZ);
}
