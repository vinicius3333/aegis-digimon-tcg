import { cityKitModels } from "@/career/city/places/cityKitModels";
import { CityLotStage } from "@/career/city/places/CityLotStage";
import type { CityPlace } from "@/career/city/places/CityPlace";
import { citySiteModel } from "@/career/city/places/citySiteModel";
import { cityStarterRestModel } from "@/career/city/places/cityStarterRestModel";
import { cityStarterStageModel } from "@/career/city/places/cityStarterStageModel";
import { getCityGroupName } from "@/career/city/places/getCityGroupName";

const models: readonly string[] = [citySiteModel, cityStarterStageModel, cityStarterRestModel, ...cityKitModels];

type Params = { name: string; places: readonly CityPlace[] };

export function isCityGroupShown({ name, places }: Params): boolean {
  const hidden = places.flatMap(({ lot, residents, isComplete }) => {
    const isBuilt = residents.length > 0;
    return [
      isBuilt ? CityLotStage.PLAIN.value : CityLotStage.BUILT.value,
      ...(isBuilt && isComplete ? [] : [CityLotStage.GROWN.value]),
    ].map((stage) => getCityGroupName({ lotId: lot.id, stage }));
  });
  return !models.includes(name) && !hidden.includes(name);
}
