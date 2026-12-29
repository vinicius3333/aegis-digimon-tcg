export function getSplatSpacing(offset: number): number {
  if (offset < 6) {
    return 0.062;
  }
  if (offset < 10) {
    return 0.075;
  }
  if (offset < 15) {
    return 0.11;
  }
  return offset < 22 ? 0.155 : 0.21;
}
