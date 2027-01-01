import type { CareerFoe } from "@aegis/shared/career/CareerRegion";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { createCareerBattleId } from "@aegis/shared/career/createCareerBattleId";
import type { DeckCards } from "@aegis/shared/decks/legality";
import type { Perk } from "@aegis/shared/roguelike/Perk";
import { getCareerFoeDeck } from "#api/career/decks/getCareerFoeDeck";
import { expandCareerCards } from "#api/career/expandCareerCards";
import type { PermanentSpec, ScenarioFixture } from "#api/engine/scenario/types";
import { buildStoryOpponentPermanent } from "#api/story/buildStoryOpponentPermanent";

type Params = { foe: CareerFoe; anomaly?: Perk };

type SeatParams = { deck: DeckCards; security: number; level?: number; name?: string };

const handSize = 5;
const standardSecurity = 5;

function createSeat({ deck, security, level, name = "" }: SeatParams) {
  const built = level ? buildStoryOpponentPermanent({ cards: deck.mainDeck, level, opponent: name }) : undefined;
  const cards = built?.remaining ?? [...deck.mainDeck];
  const battleArea: PermanentSpec[] = built ? [built.permanent] : [];
  return {
    hand: cards.slice(0, handSize),
    security: cards.slice(handSize, handSize + security),
    deck: cards.slice(handSize + security),
    eggDeck: [...deck.eggDeck],
    battleArea,
  };
}

export function getCareerScenario({ foe, anomaly = foe.anomaly }: Params): ScenarioFixture {
  const starter = CareerStarter.AGUMON;
  return {
    name: createCareerBattleId({ foeId: foe.id }),
    memory: 0,
    turnSeat: 0,
    turnCount: 0,
    isFirstPlayersFirstTurn: true,
    openingMulligan: true,
    anomaly,
    perkSeat: 0,
    rivalPerk: foe.perk,
    presentation: { timed: false },
    board: {
      0: createSeat({
        deck: { mainDeck: expandCareerCards(starter.main), eggDeck: expandCareerCards(starter.eggs) },
        security: standardSecurity,
      }),
      1: createSeat({
        deck: getCareerFoeDeck({ foeId: foe.id }),
        security: foe.security ?? standardSecurity,
        level: foe.openingLevel,
        name: foe.name,
      }),
    },
  };
}
