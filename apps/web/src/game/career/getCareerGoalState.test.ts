import { CareerGoalKind } from "@aegis/shared/career/CareerGoalKind";
import { isCareerGoalMet } from "@aegis/shared/career/isCareerGoalMet";
import { describe, expect, it } from "vitest";
import { CareerGoalState } from "@/game/career/CareerGoalState";
import { getCareerGoalState } from "@/game/career/getCareerGoalState";

const digimonCardId = "BT1-010";
const tamerCardId = "BT1-085";
const optionCardId = "BT1-090";
const { ON_TRACK, AT_RISK, LOST } = CareerGoalState;

describe("the bonus goal during a battle", () => {
  it.each([
    [1, ON_TRACK.value],
    [11, ON_TRACK.value],
    [12, AT_RISK.value],
    [14, AT_RISK.value],
    [15, LOST.value],
  ])("reads turn %i of 14 as %s", (turnCount, expected) => {
    const goal = { kind: CareerGoalKind.WIN_BY_TURN.value, amount: 14 };
    expect(getCareerGoalState({ goal, mainDeck: [], turnCount, securityCount: 5 })).toBe(expected);
  });

  it.each([
    [5, ON_TRACK.value],
    [3, ON_TRACK.value],
    [2, AT_RISK.value],
    [1, LOST.value],
    [0, LOST.value],
  ])("reads %i security cards with a minimum of 2 as %s", (securityCount, expected) => {
    const goal = { kind: CareerGoalKind.KEEP_SECURITY.value, amount: 2 };
    expect(getCareerGoalState({ goal, mainDeck: [], turnCount: 5, securityCount })).toBe(expected);
  });

  it.each([
    [CareerGoalKind.NO_TAMERS.value, [digimonCardId, optionCardId], ON_TRACK.value],
    [CareerGoalKind.NO_TAMERS.value, [digimonCardId, tamerCardId], LOST.value],
    [CareerGoalKind.NO_OPTIONS.value, [digimonCardId, tamerCardId], ON_TRACK.value],
    [CareerGoalKind.NO_OPTIONS.value, [digimonCardId, optionCardId], LOST.value],
  ])("reads the deck for %s", (kind, mainDeck, expected) => {
    expect(getCareerGoalState({ goal: { kind }, mainDeck, turnCount: 1, securityCount: 5 })).toBe(expected);
  });

  it("is lost exactly when the server would refuse the goal", () => {
    for (const kind of [CareerGoalKind.WIN_BY_TURN.value, CareerGoalKind.KEEP_SECURITY.value]) {
      for (let count = 0; count <= 8; count += 1) {
        const params = { goal: { kind, amount: 4 }, mainDeck: [], turnCount: count, securityCount: count };
        expect(getCareerGoalState(params) === LOST.value).toBe(!isCareerGoalMet(params));
      }
    }
  });
});
