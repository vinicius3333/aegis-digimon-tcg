import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";

export function countCareerPacks(orders: readonly CareerPackOrder[]): number {
  return orders.reduce((sum, { amount }) => sum + amount, 0);
}
