import type { CareerScope } from "@aegis/shared/career/CareerScope";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";

export type CareerOpeningOrder = CareerPackOrder & { scope: CareerScope; season?: number };
