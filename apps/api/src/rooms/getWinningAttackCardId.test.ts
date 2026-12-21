import { expect, it } from "vitest";
import { advance } from "#api/engine/testkit/advance";
import { attackPlayer } from "#api/engine/testkit/attackPlayer";
import { finishTurnLoop } from "#api/engine/testkit/finishTurnLoop";
import { setupScenario } from "#api/engine/testkit/scenario";
import { getWinningAttackCardId } from "#api/rooms/getWinningAttackCardId";

it("credits only the winner's top card at the moment of a direct finishing attack", async () => {
  const deck = { deckId: "red", deckName: "Red", mainDeck: ["BT1-009", "BT1-015"], eggDeck: [] };
  const credited: (string | undefined)[] = [];
  const setup = setupScenario(
    {
      memory: 3,
      turnSeat: 0,
      turnCount: 3,
      isFirstPlayersFirstTurn: false,
      board: {
        0: { battleArea: [{ card: "BT1-015", as: "attacker", under: ["BT1-009"] }], deck: ["BT1-009", "BT1-009"] },
        1: { security: 0, deck: ["BT1-009"] },
      },
    },
    {
      onEvent(event) {
        if (event.kind === "gameOver") {
          const params = { engine: setup.engine, event, deck, seat: 0 as const };
          credited.push(
            getWinningAttackCardId(params),
            getWinningAttackCardId({ ...params, seat: 1 }),
            getWinningAttackCardId({ ...params, deck: { ...deck, mainDeck: ["BT1-009"] } }),
            getWinningAttackCardId({ ...params, event: { ...event, reason: "surrender" } }),
            getWinningAttackCardId({ ...params, event: { ...event, reason: "effect" } }),
          );
        }
      },
    },
  );
  const loop = setup.engine.startTurnLoop();
  try {
    await advance(setup.engine).waitForMainPhase(0);
    await attackPlayer({ setup, seat: 0, attacker: setup.perm("attacker") });
    expect(credited).toEqual(["BT1-015", undefined, undefined, undefined, undefined]);
  } finally {
    await finishTurnLoop({ setup, loop });
  }
});
