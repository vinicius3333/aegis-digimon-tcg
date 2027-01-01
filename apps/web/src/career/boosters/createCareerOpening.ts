import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import type { CareerOpening } from "@/career/boosters/CareerOpening";
import { getCareerSpareData } from "@/career/boosters/getCareerSpareData";
import { getPackCardKey } from "@/packOpening/getPackCardKey";

type Params = Pick<CareerOpening, "lots" | "sealedCount"> & {
  before: CareerCollection;
  after: CareerCollection;
};

export function createCareerOpening({ lots, sealedCount, before, after }: Params): CareerOpening {
  const drawn = lots.flatMap(({ packs }) => packs.flat());
  const isMissing = (id: string) => !before.cards[id] && !before.alternateArts?.[id];
  return {
    lots,
    sealedCount,
    newPrintingIds: new Set(drawn.map(getPackCardKey).filter(isMissing)),
    spareData: getCareerSpareData(after) - getCareerSpareData(before),
  };
}
