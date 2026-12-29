import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { CareerError } from "#api/career/CareerError";

export function requireCareerBoosterCount(amount: unknown): number {
  if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 1 || amount > careerEconomy.boosterMaximum) {
    throw new CareerError(CareerErrorCode.INVALID.value);
  }
  return amount;
}
