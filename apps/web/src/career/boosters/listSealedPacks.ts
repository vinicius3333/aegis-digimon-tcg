import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";

export function listSealedPacks(packs: CareerCounts): CareerPackOrder[] {
  return Object.entries(packs).flatMap(([productId, amount]) => (amount > 0 ? [{ productId, amount }] : []));
}
