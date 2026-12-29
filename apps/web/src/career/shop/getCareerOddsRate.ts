import { BOOSTER_BOX_PACK_COUNT } from "@/packOpening/BoosterProgress";

const HALF_HITS = 2;

type Params = { perBox: number };

function findCommonDivisor(first: number, second: number): number {
  return second === 0 ? first : findCommonDivisor(second, first % second);
}

export function getCareerOddsRate({ perBox }: Params): { hits: number; packs: number } {
  const hits = Math.round(perBox * HALF_HITS);
  const packs = BOOSTER_BOX_PACK_COUNT * HALF_HITS;
  const divisor = findCommonDivisor(hits, packs);
  return { hits: hits / divisor, packs: packs / divisor };
}
