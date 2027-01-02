import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "security-option-plays-digimon-that-deletes-attacker",
  turnSeat: 0,
  turnCount: 3,
  memory: 3,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      deck: ["BT1-009", "BT1-009", "BT1-009"],
      security: ["BT1-009", "BT1-009"],
      battleArea: [{ card: "ST23-03", as: "attacker" }],
    },
    1: {
      deck: ["BT1-009", "BT1-009", "BT1-009"],
      security: [{ card: "EX12-074", as: "option" }, "BT1-009"],
      trash: [{ card: "EX12-062", as: "kokeshimon" }],
    },
  },
};

export default fixture;
