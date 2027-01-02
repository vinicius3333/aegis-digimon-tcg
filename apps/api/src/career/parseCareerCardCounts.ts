import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { CareerError } from "#api/career/CareerError";

type Params = { cards: unknown; allowZero?: boolean };

export function parseCareerCardCounts({ cards, allowZero = false }: Params): [string, number][] {
  const entries = typeof cards === "object" && cards !== null && !Array.isArray(cards) ? Object.entries(cards) : [];
  const minimum = allowZero ? 0 : 1;
  if (entries.length === 0 || entries.some(([, amount]) => !Number.isSafeInteger(amount) || amount < minimum)) {
    throw new CareerError(CareerErrorCode.INVALID.value);
  }
  return entries;
}
