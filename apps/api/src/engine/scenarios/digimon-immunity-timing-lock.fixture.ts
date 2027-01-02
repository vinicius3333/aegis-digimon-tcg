import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "digimon-immunity-timing-lock",
  memory: 10,
  turnSeat: 0,
  turnCount: 4,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      battleArea: [{ card: "BT1-085", as: "tamer" }],
      hand: [
        { card: "ST22-04", as: "digimonLock" },
        { card: "P-095", as: "optionLock" },
      ],
      deck: Array<string>(8).fill("BT1-009"),
      security: Array<string>(5).fill("BT1-009"),
    },
    1: {
      battleArea: [{ card: "EX6-018", as: "lucemon", dp: 12000 }],
      hand: [
        { card: "AD1-018", as: "lordKnightmon" },
        { card: "EX14-051", as: "chaosMode" },
        { card: "BT1-009", as: "discard" },
      ],
      deck: Array<string>(8).fill("BT1-009"),
      security: Array<string>(5).fill("BT1-009"),
    },
  },
};

export default fixture;
