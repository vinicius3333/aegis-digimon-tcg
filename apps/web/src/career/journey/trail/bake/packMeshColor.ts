export function packMeshColor(color: number): [high: number, low: number] {
  const red = Math.round((((color >> 16) & 255) / 255) * 31);
  const green = Math.round((((color >> 8) & 255) / 255) * 63);
  const blue = Math.round(((color & 255) / 255) * 31);
  const packed = red * 2048 + green * 32 + blue;
  return [packed >> 8, packed & 255];
}
