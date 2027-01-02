import type { CareerPackLot } from "@/career/boosters/CareerPackLot";

export type CareerOpening = {
  lots: readonly CareerPackLot[];
  newPrintingIds: ReadonlySet<string>;
  spareData?: number;
  sealedCount?: number;
};
