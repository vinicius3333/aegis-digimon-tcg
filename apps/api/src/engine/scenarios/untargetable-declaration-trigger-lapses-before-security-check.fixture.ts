import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "untargetable-declaration-trigger-lapses-before-security-check",
  memory: 3,
  turnSeat: 0,
  turnCount: 5,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      battleArea: [
        { card: "AD1-021", as: "marcus" },
        { card: "AD1-016", as: "shineGreymon" },
      ],
      security: 5,
      deck: Array(16).fill("BT1-009"),
    },
    1: {
      security: [{ card: "LM-032", as: "purpleScramble" }, "BT1-009", "BT1-009"],
      trash: [{ card: "EX14-014", as: "gizamon" }],
      deck: Array(16).fill("BT1-009"),
    },
  },
};

export default fixture;
