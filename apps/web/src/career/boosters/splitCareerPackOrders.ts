import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";

export function splitCareerPackOrders(orders: readonly CareerPackOrder[]): CareerPackOrder[] {
  const { boosterMaximum } = careerEconomy;
  return orders.flatMap(({ productId, amount }) =>
    Array.from({ length: Math.ceil(amount / boosterMaximum) }, (_, index) => ({
      productId,
      amount: Math.min(boosterMaximum, amount - index * boosterMaximum),
    })),
  );
}
