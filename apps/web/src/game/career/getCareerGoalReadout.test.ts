import { describe, expect, it } from "vitest";
import { getCareerGoalReadout } from "@/game/career/getCareerGoalReadout";

type State = Parameters<typeof getCareerGoalReadout>[0]["state"];

function createState(values: { gameOver?: boolean; winnerSeat?: number; securityCount?: number }): State {
  const { gameOver = false, winnerSeat = -1, securityCount = 5 } = values;
  return { gameOver, winnerSeat, turnCount: 6, players: [{ securityCount }, { securityCount: 0 }] } as unknown as State;
}

describe("the bonus goal of a Career battle", () => {
  it("exists only for a Career rival, and once the deck is known", () => {
    const state = createState({});
    expect(getCareerGoalReadout({ foeId: undefined, mainDeck: [], state, viewerSeat: 0 })).toBeUndefined();
    expect(getCareerGoalReadout({ foeId: "agumon", mainDeck: undefined, state, viewerSeat: 0 })).toBeUndefined();
    const readout = getCareerGoalReadout({ foeId: "agumon", mainDeck: [], state, viewerSeat: 0 });
    expect(readout?.goal.amount).toBe(2);
    expect(readout?.isMet).toBeUndefined();
  });

  it.each([
    [{ winnerSeat: 0, securityCount: 2 }, true],
    [{ winnerSeat: 0, securityCount: 1 }, false],
    [{ winnerSeat: 1, securityCount: 5 }, false],
    [{ winnerSeat: -1, securityCount: 5 }, false],
  ])("settles %o as %s", (values, expected) => {
    const state = createState({ gameOver: true, ...values });
    expect(getCareerGoalReadout({ foeId: "agumon", mainDeck: [], state, viewerSeat: 0 })?.isMet).toBe(expected);
  });
});
