import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { parseCareerBattleId } from "@aegis/shared/career/parseCareerBattleId";
import { allCards } from "@aegis/shared/cards/registry";
import { CardKind } from "@aegis/shared/schema/enums";
import { getCareerScenario } from "#api/career/getCareerScenario";
import type { SoloBattle } from "#api/story/SoloBattle";

function findPersonaId(name: string): string | undefined {
  const card = allCards().find((entry) => entry.nameEn === name && entry.kinds.includes(CardKind.Digimon));
  return card ? `digimon:${card.cardId}` : undefined;
}

export function findCareerBattle(id: string): SoloBattle | undefined {
  const parsed = parseCareerBattleId(id);
  const found = findCareerFoe(parsed?.foeId);
  if (!parsed || !found) {
    return undefined;
  }
  const { foe, region } = found;
  return {
    id,
    deckName: region.name,
    opponentName: foe.name,
    fixture: getCareerScenario({ foe, anomaly: parsed.anomaly }),
    shuffleDecks: true,
    career: {
      foeId: foe.id,
      format: region.format,
      botDifficulty: region.botDifficulty,
      personaId: findPersonaId(foe.name),
      dailyAnomaly: parsed.anomaly,
    },
  };
}
