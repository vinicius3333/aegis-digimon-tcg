import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "victorygreymon-terminal-security",
  turnSeat: 1,
  turnCount: 4,
  memory: 3,
  isFirstPlayersFirstTurn: false,
  presentation: { opponent: { endBreeding: true, main: [{ kind: "attack" }], fallbackMain: "end" } },
  board: {
    0: { battleArea: ["EX14-067"], security: ["EX14-012", "BT1-010"], deck: ["BT1-009", "BT1-009"] },
    1: { battleArea: [{ card: "BT1-009", dp: 14000 }], security: 3, deck: ["BT1-010", "BT1-010"] },
  },
};

export default fixture;
