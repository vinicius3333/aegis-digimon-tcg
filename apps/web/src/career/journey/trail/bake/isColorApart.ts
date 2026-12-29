const APART = 36;
const SHIFTS = [16, 8, 0] as const;

export function isColorApart(left: number, right: number): boolean {
  return left !== right && SHIFTS.some((shift) => Math.abs(((left >> shift) & 255) - ((right >> shift) & 255)) > APART);
}
