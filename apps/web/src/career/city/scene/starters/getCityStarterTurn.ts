type Params = { index: number; focusedIndex: number };

const THIRD = (Math.PI * 2) / 3;

export function getCityStarterTurn({ index, focusedIndex }: Params): number {
  const steps = (index - focusedIndex + 3) % 3;
  return (steps === 2 ? -1 : steps) * THIRD;
}
