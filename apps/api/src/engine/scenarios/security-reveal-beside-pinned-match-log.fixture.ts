import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "security-reveal-beside-pinned-match-log",
  board: {
    0: {
      battleArea: [{ card: "BT1-010", as: "attacker" }],
      deck: Array(10).fill("BT1-010"),
      security: 5,
    },
    1: {
      deck: ["ST3-02", "ST1-03", ...Array(8).fill("ST3-02")],
      security: ["LM-064", "ST1-03", "ST1-03", "ST1-03", "ST1-03"],
    },
  },
  memory: 3,
  turnSeat: 0,
  turnCount: 4,
  isFirstPlayersFirstTurn: false,
};

export default fixture;
