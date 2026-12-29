import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import type { ColorName } from "@/design/theme";

export type CareerHeap = { id: string; color?: ColorName; cards: CareerCounts; count: number; value: number };
