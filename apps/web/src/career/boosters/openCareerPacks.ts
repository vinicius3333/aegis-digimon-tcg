import type { CareerState } from "@aegis/shared/career/CareerContracts";
import type { PackCard } from "@aegis/shared/packOpening/PackCard";
import type { CareerPackLot } from "@/career/boosters/CareerPackLot";
import { countCareerPacks } from "@/career/boosters/countCareerPacks";
import { splitCareerPackOrders } from "@/career/boosters/splitCareerPackOrders";
import { careerApi } from "@/career/careerApi";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";

type Result = { state: CareerState; lots: CareerPackLot[]; sealedCount: number };

export async function openCareerPacks(packs: readonly CareerPackOrder[]): Promise<Result> {
  const [first, ...others] = splitCareerPackOrders(packs);
  const start = await careerApi.openPacks(first!);
  const opened = new Map<string, readonly PackCard[][]>([[first!.productId, start.packs]]);
  let { state } = start;
  let sealedCount = 0;
  for (const [index, order] of others.entries()) {
    try {
      const next = await careerApi.openPacks(order);
      state = next.state;
      opened.set(order.productId, [...(opened.get(order.productId) ?? []), ...next.packs]);
    } catch {
      sealedCount = countCareerPacks(others.slice(index));
      break;
    }
  }
  return { state, lots: [...opened].map(([productId, drawn]) => ({ productId, packs: drawn })), sealedCount };
}
