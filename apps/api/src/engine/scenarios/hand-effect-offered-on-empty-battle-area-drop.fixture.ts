import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "hand-effect-offered-on-empty-battle-area-drop",
  memory: 6,
  turnSeat: 0,
  turnCount: 2,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      eggDeck: ["BT15-001"],
      breeding: { card: "BT15-006", as: "demiMeramon" },
      hand: [{ card: "EX10-012", as: "metalSeadramon" }],
      deck: Array.from({ length: 16 }, () => "BT1-010"),
      security: 5,
    },
    1: {
      battleArea: [{ card: "BT1-010", as: "opponentDigimon" }],
      deck: Array.from({ length: 16 }, () => "BT1-010"),
      security: 5,
    },
  },
};

export default fixture;
