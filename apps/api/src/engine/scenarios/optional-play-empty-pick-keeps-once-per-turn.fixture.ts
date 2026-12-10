import type { ScenarioFixture } from "#api/engine/scenario/types";

export default {
  memory: 5,
  turnSeat: 0,
  turnCount: 0,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      battleArea: [{ card: "EX13-045", as: "examon" }],
      hand: [{ card: "EX13-021", as: "wingdramon" }],
      deck: ["BT1-009", "BT1-009", "BT1-009", "BT1-009"],
      security: 3,
    },
    1: {
      deck: ["BT1-009", "BT1-009", "BT1-009", "BT1-009"],
      security: [
        { card: "BT25-082", as: "firstSecurityDigimon" },
        { card: "BT1-010", as: "secondSecurityDigimon" },
        "BT1-010",
      ],
    },
  },
} satisfies ScenarioFixture;

export const mainActivationFixture = {
  memory: 5,
  turnSeat: 0,
  turnCount: 0,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      battleArea: [{ card: "BT20-013", as: "baohuckmon" }],
      hand: [{ card: "BT10-085", as: "sistermon" }],
      deck: ["BT1-009", "BT1-009", "BT1-009", "BT1-009"],
      security: 3,
    },
    1: {
      deck: ["BT1-009", "BT1-009", "BT1-009", "BT1-009"],
      security: 3,
    },
  },
} satisfies ScenarioFixture;
