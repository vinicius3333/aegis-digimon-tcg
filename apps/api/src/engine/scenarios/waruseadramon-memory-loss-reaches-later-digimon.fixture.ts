import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "waruseadramon-memory-loss-reaches-later-digimon",
  board: {
    0: {
      battleArea: [{ card: "BT15-078", as: "waruSeadramon" }],
      deck: ["BT1-009", "BT1-009", "BT1-009", "BT1-009"],
      security: ["BT1-009", "BT1-009", "BT1-009"],
    },
    1: {
      trash: [
        { card: "BT15-070", as: "firstPlayed" },
        { card: "BT15-070", as: "laterPlayed" },
      ],
      deck: ["BT1-009", "BT1-009", "BT1-009", "BT1-009"],
      security: ["BT1-009", "BT1-009", "BT1-009"],
    },
  },
  memory: 3,
  turnSeat: 0,
  turnCount: 3,
  isFirstPlayersFirstTurn: false,
};

export default fixture;
