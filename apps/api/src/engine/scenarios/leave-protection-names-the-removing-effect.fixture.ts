import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "leave-protection-names-the-removing-effect",
  memory: 5,
  turnSeat: 0,
  turnCount: 4,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      battleArea: [{ card: "BT2-027", as: "zudomon" }],
      hand: [{ card: "EX13-023", as: "ulforce" }],
      security: 5,
      deck: Array<string>(12).fill("BT1-009"),
    },
    1: {
      battleArea: [
        {
          card: "EX13-060",
          as: "alphamon",
          under: [
            { card: "EX13-057", as: "first-grademon" },
            { card: "EX13-057", as: "second-grademon" },
          ],
        },
      ],
      security: 5,
      deck: Array<string>(12).fill("BT1-009"),
    },
  },
};

export default fixture;
