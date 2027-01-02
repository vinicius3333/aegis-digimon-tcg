import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "retaliation-spares-tamer-left-by-armor-purge",
  board: {
    0: {
      battleArea: [{ card: "BT1-009", as: "retaliating", under: ["BT26-070", "ST23-12"] }],
      deck: Array(5).fill("BT1-009"),
      security: 3,
    },
    1: {
      battleArea: [
        { card: "BT27-048", as: "stegomon", under: [{ card: "BT27-092", as: "kurataTamer" }], suspended: true },
      ],
      deck: Array(5).fill("BT1-009"),
      security: 3,
    },
  },
  turnSeat: 0,
  turnCount: 4,
  memory: 3,
  isFirstPlayersFirstTurn: false,
};

export default fixture;
