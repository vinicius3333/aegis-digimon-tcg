import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "homeros-main-actions",
  memory: 3,
  turnSeat: 0,
  turnCount: 4,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      battleArea: ["BT24-088", "BT24-102"],
      breeding: { card: "BT25-031", under: ["BT25-003"], as: "patamon" },
      trash: ["BT24-033", "BT26-022", "BT25-044"],
      hand: ["BT24-058", "BT24-058", "BT25-037"],
      deck: ["BT25-034", "BT1-009", "BT1-009"],
      security: 5,
    },
    1: { battleArea: ["BT26-065", "BT26-091"], deck: ["BT1-009", "BT1-009"], security: 6 },
  },
};

export default fixture;
