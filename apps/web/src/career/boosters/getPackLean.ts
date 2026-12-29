type Params = { x: number; y: number; box: { left: number; top: number; width: number; height: number } };

const MAXIMUM_DEGREES = 16;

function getShare(offset: number, length: number): number {
  return Math.max(-1, Math.min(1, (offset / length) * 2 - 1)) || 0;
}

export function getPackLean({ x, y, box }: Params): string {
  const across = getShare(x - box.left, box.width);
  const down = getShare(y - box.top, box.height);
  return `rotateX(${(-down * MAXIMUM_DEGREES).toFixed(2)}deg) rotateY(${(across * MAXIMUM_DEGREES).toFixed(2)}deg)`;
}
