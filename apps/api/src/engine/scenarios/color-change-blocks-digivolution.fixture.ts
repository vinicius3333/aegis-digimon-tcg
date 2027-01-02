import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "color-change-blocks-digivolution",
  memory: 9,
  turnSeat: 1,
  turnCount: 1,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      battleArea: [
        { card: "EX13-042", as: "recolored" },
        { card: "BT24-050", as: "green" },
      ],
      hand: [{ card: "EX13-043", as: "leopardmon" }],
      deck: Array<string>(8).fill("BT1-010"),
      security: Array<string>(5).fill("BT1-010"),
    },
    1: {
      hand: [{ card: "BT18-078", as: "duskmon" }],
      deck: Array<string>(8).fill("BT1-010"),
      security: Array<string>(5).fill("BT1-010"),
    },
  },
  presentation: {
    opponent: {
      endBreeding: true,
      fallbackMain: "end",
      main: [{ kind: "play", card: "BT18-078" }],
      decisions: [
        { sourceCard: "BT18-078", kind: "chooseTargets", target: "recolored" },
        { sourceCard: "BT18-078", kind: "chooseOption", choice: "Red" },
      ],
    },
  },
};

export default fixture;
