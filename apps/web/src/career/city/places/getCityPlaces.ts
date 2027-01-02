import { careerRegions } from "@aegis/shared/career/careerRegions";
import { CareerService } from "@aegis/shared/career/CareerService";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { isCareerRegionComplete } from "@aegis/shared/career/isCareerRegionComplete";
import { CareerSection } from "@/career/CareerSection";
import { careerServices } from "@/career/careerServices";
import { careerShopkeeper } from "@/career/careerShopkeeper";
import { CityLotId } from "@/career/city/places/CityLotId";
import { cityLots } from "@/career/city/places/cityLots";
import type { CityPlace } from "@/career/city/places/CityPlace";
import { getFoeLotId } from "@/career/city/places/getFoeLotId";
import type { NextCareerFoe } from "@/career/findNextCareerFoe";
import { careerFoeCards } from "@/career/journey/trail/careerFoeCards";

type Params = { victories: readonly string[]; next: NextCareerFoe | undefined };

export function getCityPlaces({ victories, next }: Params): CityPlace[] {
  const nextLotId = next && getFoeLotId({ foeId: next.foe.id });

  return cityLots.map((lot): CityPlace => {
    if (lot.id === CityLotId.SHOP.value) {
      return {
        lot,
        name: careerShopkeeper.name,
        cardId: careerShopkeeper.cardId,
        residents: [careerShopkeeper],
        route: { section: CareerSection.SHOP.value },
      };
    }
    const nextName = lot.id === nextLotId ? next?.foe.name : undefined;
    const foes = victories
      .filter((foeId) => getFoeLotId({ foeId }) === lot.id)
      .flatMap((foeId) => findCareerFoe(foeId)?.foe ?? []);
    const residents = foes.map(({ id, name }) => ({ foeId: id, name, cardId: careerFoeCards[id] ?? "" }));
    const shown = foes.find((foe) => foe.boss) ?? foes.at(-1);
    if (!shown) {
      const route = nextName ? { section: CareerSection.JOURNEY.value, id: next?.region.id } : undefined;
      return { lot, residents, nextName, route };
    }
    const place = {
      lot,
      residents,
      nextName,
      name: shown.name,
      cardId: careerFoeCards[shown.id],
    };
    const service = Object.values(CareerService).find(({ value }) => value === lot.id);
    if (service) {
      return { ...place, route: { section: careerServices[service.value].section } };
    }
    if (lot.id === CityLotId.ARENA.value) {
      return { ...place, route: { section: CareerSection.ROGUELIKE.value } };
    }
    const region = careerRegions.find(({ id }) => id === lot.id);
    return { ...place, isComplete: Boolean(region && isCareerRegionComplete({ region, victories })) };
  });
}
