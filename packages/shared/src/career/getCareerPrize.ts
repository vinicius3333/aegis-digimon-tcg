import type { CareerFoe } from "#shared/career/CareerRegion";
import { careerAreas } from "#shared/career/careerAreas";
import { getCareerJourneyProgress } from "#shared/career/getCareerJourneyProgress";
import { careerEconomy } from "#shared/career/careerEconomy";

type Params = { foe: CareerFoe; victories: readonly string[] };

type BonusParams = { foe: CareerFoe; regionIndex: number };

export function getCareerPrize({ foe, victories }: Params) {
  const firstWin = !victories.includes(foe.id);
  const regionIndex = careerAreas.findIndex(({ foes }) => foes.some(({ id }) => id === foe.id));
  const bosses = careerAreas
    .slice(0, firstWin ? undefined : regionIndex + 1)
    .flatMap(({ foes }) => foes)
    .filter(({ id, boss }) => boss && victories.includes(id)).length;
  const hasBoosterChoice = firstWin && foe.boss === true;
  const { bossBits, bossPacks, victoryBits, victoryPacks, bitsPerBoss, dataPerBoss } = careerEconomy;
  const basePacks = foe.boss ? bossPacks : victoryPacks;
  const { isComplete } = getCareerJourneyProgress({ victories });
  const bonus = isComplete ? getCompletedBonus({ foe, regionIndex }) : { bits: 0, data: 0 };
  return {
    bits: (hasBoosterChoice ? bossBits : victoryBits) + bosses * bitsPerBoss + bonus.bits,
    data: bosses * dataPerBoss + bonus.data,
    packs: firstWin ? basePacks : 0,
    hasBoosterChoice,
  };
}

function getCompletedBonus({ foe: { boss }, regionIndex }: BonusParams) {
  const { completedBitsPerRegion, completedDataPerRegion, completedBossBits, completedBossData } = careerEconomy;
  return {
    bits: regionIndex * completedBitsPerRegion + (boss ? completedBossBits : 0),
    data: regionIndex * completedDataPerRegion + (boss ? completedBossData : 0),
  };
}
