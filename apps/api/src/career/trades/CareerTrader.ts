import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import type { CareerProfileRecord } from "#api/career/careerRecords";

export type CareerTrader = {
  starters: CareerProfileRecord["starters"];
  victories: string[];
  collection: CareerCollection;
};
