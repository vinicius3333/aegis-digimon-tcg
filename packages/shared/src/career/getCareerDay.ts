type Params = { now: number };

const dayMs = 24 * 60 * 60 * 1000;

export function getCareerDay({ now }: Params): { index: number; startsAt: number } {
  const index = Math.floor(now / dayMs);
  return { index, startsAt: index * dayMs };
}
