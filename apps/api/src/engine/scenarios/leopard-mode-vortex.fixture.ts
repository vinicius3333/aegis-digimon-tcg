import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "leopard-mode-vortex",
  memory: 3,
  turnSeat: 0,
  turnCount: 4,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      battleArea: [{ card: "BT13-056", as: "base", under: ["BT1-071"] }],
      hand: [{ card: "EX14-033", as: "mode" }],
      deck: ["BT1-010", "BT1-010", "BT1-010"],
    },
    1: {
      battleArea: [{ card: "BT1-009", suspended: true }],
      security: ["BT1-010", "BT1-010"],
      deck: ["BT1-010", "BT1-010"],
    },
  },
};

export default fixture;
