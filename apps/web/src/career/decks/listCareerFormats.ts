import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { getCareerJourneyProgress } from "@aegis/shared/career/getCareerJourneyProgress";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { isCareerRegionOpen } from "@aegis/shared/career/isCareerRegionOpen";
import type { DeckFormat } from "@aegis/shared/deckFormat";

type Params = { victories: readonly string[] };

export function listCareerFormats({ victories }: Params): DeckFormat[] {
  const open = careerAreas.filter((region) => isCareerRegionOpen({ region, victories }));
  const formats = new Set<DeckFormat>(open.map((region) => region.format));
  if (getCareerJourneyProgress({ victories }).isComplete) {
    formats.add(CareerLeagueBand.STANDARD.value);
  }
  return [...formats];
}
