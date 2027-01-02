import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import type { CareerFoe, CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import type { CareerNews } from "@/career/result/CareerNews";
import { listCareerOpenings } from "@/career/result/listCareerOpenings";
import type { Locale } from "@/i18n/locales";
import type { Translate } from "@/i18n/translationTypes";

type Params = {
  foe: CareerFoe;
  region: CareerRegion;
  profile: Pick<CareerProfile, "victories" | "arenaWins">;
  locale: Locale;
  t: Translate;
};

export function listCareerNews({ foe, region, profile, locale, t }: Params): CareerNews[] {
  const { arenaWins } = profile;
  const earlier = profile.victories.filter((foeId) => foeId !== foe.id);
  const openings = listCareerOpenings({
    before: listCareerUnlocks({ victories: earlier, arenaWins }),
    after: listCareerUnlocks({ victories: [...earlier, foe.id], arenaWins }),
    locale,
    t,
  });
  const regions = foe.boss
    ? careerAreas
        .filter(({ requires, name }) => requires === region.id && name !== region.name)
        .map(({ name }): CareerNews => ({ icon: "map", label: name }))
    : [];
  return [...openings, ...regions];
}
