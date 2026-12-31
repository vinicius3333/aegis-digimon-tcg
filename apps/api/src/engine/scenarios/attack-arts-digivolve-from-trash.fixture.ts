import type { ScenarioFixture } from "../scenario/types.js";
import { dealtCards } from "../scenario/dealtCards.js";
import { BLUE_DECK, RED_DECK } from "../testDecks.js";

const libraryIndices = Array.from({ length: 30 }, (_, index) => index);
const securityIndices = [30, 31, 32, 33, 34];

const fixture: ScenarioFixture = {
  name: "attack-arts-digivolve-from-trash",
  board: {
    "0": {
      hand: ["BT1-010", "BT1-010", "BT1-010", "BT1-010"],
      deck: dealtCards({ deck: BLUE_DECK, seat: 0, indices: libraryIndices }),
      battleArea: [{ card: "EX11-049", as: "punkmon", dp: 6000 }],
      trash: [
        { card: "EX11-050", as: "loudmon" },
        { card: "LM-068", as: "heavyMetaldramon" },
        { card: "EX7-055", as: "revived" },
      ],
      security: dealtCards({ deck: BLUE_DECK, seat: 0, indices: securityIndices }),
    },
    "1": {
      deck: dealtCards({ deck: RED_DECK, seat: 1, indices: libraryIndices }),
      battleArea: [
        { card: "BT1-020", as: "firstTarget" },
        { card: "BT1-020", as: "secondTarget" },
      ],
      security: dealtCards({ deck: RED_DECK, seat: 1, indices: securityIndices }),
    },
  },
  memory: 5,
  turnSeat: 0,
  turnCount: 0,
  isFirstPlayersFirstTurn: false,
};

export default fixture;
