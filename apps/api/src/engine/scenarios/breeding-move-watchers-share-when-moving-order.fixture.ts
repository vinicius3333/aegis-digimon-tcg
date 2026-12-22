import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "breeding-move-watchers-share-when-moving-order",
  memory: 1,
  turnSeat: 0,
  turnCount: 4,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      battleArea: [
        { card: "BT8-092", as: "yuji" },
        { card: "BT1-089", as: "mimi" },
        { card: "BT1-079", as: "greenLevelFive" },
      ],
      breeding: { card: "EX13-049", as: "dorumon" },
      deck: [{ card: "BT8-033", as: "topCard" }, ...Array(15).fill("BT27-008")],
      security: 5,
    },
    1: { security: 5, deck: Array(16).fill("BT1-009") },
  },
};

export default fixture;
