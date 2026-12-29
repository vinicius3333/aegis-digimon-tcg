import type { CareerFoe } from "#shared/career/CareerRegion";
import { careerAreas } from "#shared/career/careerAreas";
import { getCareerJourneyProgress } from "#shared/career/getCareerJourneyProgress";
import { careerEconomy } from "#shared/career/careerEconomy";

type Params = { foe: CareerFoe; victories: readonly string[] };

const bossIds = careerAreas.flatMap(({ foes }) => foes.filter((foe) => foe.boss).map((foe) => foe.id));

export function getCareerPrize({ foe, victories }: Params) {
  if (getCareerJourneyProgress({ victories }).isComplete) {
    return {
      bits: careerEconomy.completedJourneyBits,
      data: careerEconomy.completedJourneyData,
      packs: 0,
      hasCardChoice: false,
    };
  }
  const bosses = bossIds.filter((id) => victories.includes(id)).length;
  const firstWin = !victories.includes(foe.id);
  const hasCardChoice = firstWin && foe.boss === true;
  const { bossBits, bossPacks, victoryBits, victoryPacks, bitsPerBoss, dataPerBoss } = careerEconomy;
  const basePacks = foe.boss ? bossPacks : victoryPacks;
  return {
    bits: (hasCardChoice ? bossBits : victoryBits) + bosses * bitsPerBoss,
    data: bosses * dataPerBoss,
    packs: firstWin ? basePacks : 0,
    hasCardChoice,
  };
}
