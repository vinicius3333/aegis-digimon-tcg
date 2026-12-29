import { CareerLeagueBand } from "#shared/career/CareerLeagueBand";
import { CareerScope } from "#shared/career/CareerScope";
import { getCareerStarterMain } from "#shared/career/getCareerStarterMain";
import { describe, expect, it } from "vitest";
import { CareerStarter } from "#shared/career/CareerStarter";
import { getCareerDeckProblem } from "#shared/career/getCareerDeckProblem";
import { isCareerGoalMet } from "#shared/career/isCareerGoalMet";

type Entries = readonly (readonly [string, number])[];

function expandCards(entries: Entries): string[] {
  return entries.flatMap(([cardId, count]) => Array.from({ length: count }, () => cardId));
}

const starterDeck = {
  mainDeck: expandCards(CareerStarter.AGUMON.main),
  eggDeck: expandCards(CareerStarter.AGUMON.eggs),
};
const starterCards = Object.fromEntries([...CareerStarter.AGUMON.main, ...CareerStarter.AGUMON.eggs]);

function replaceCards(cardId: string, count: number) {
  return { ...starterDeck, mainDeck: [...starterDeck.mainDeck.slice(count), ...Array(count).fill(cardId)] };
}

describe("career decks", () => {
  it.each(Object.values(CareerStarter))("starts $digimon with a legal BT5 deck of owned cards", (starter) => {
    const deck = { mainDeck: expandCards(starter.main), eggDeck: expandCards(starter.eggs) };
    const owned = Object.fromEntries([...starter.main, ...starter.eggs]);
    expect(deck.mainDeck).toHaveLength(50);
    expect(getCareerDeckProblem({ deck, owned, format: "BT5" })).toBeUndefined();
  });

  it.each(Object.values(CareerStarter))("offers a legal $digimon deck in Ranked", (starter) => {
    const main = getCareerStarterMain({ starter, scope: CareerScope.LEAGUE.value });
    const deck = { mainDeck: expandCards(main), eggDeck: expandCards(starter.eggs) };
    const owned = Object.fromEntries([...main, ...starter.eggs]);
    expect(getCareerDeckProblem({ deck, owned, format: CareerLeagueBand.STANDARD.value })).toBeUndefined();
    expect(getCareerStarterMain({ starter, scope: CareerScope.JOURNEY.value })).toEqual(starter.main);
  });

  it("refuses cards the player does not own", () => {
    expect(getCareerDeckProblem({ deck: starterDeck, owned: { ...starterCards, "ST1-11": 1 }, format: "BT5" })).toEqual(
      { problem: "missing-cards", cardIds: ["ST1-11"] },
    );
  });

  it("applies the ban list of the era instead of the current one", () => {
    const owned = { ...starterCards, "BT5-109": 4, "BT6-015": 4 };
    const mega = replaceCards("BT5-109", 1);
    expect(getCareerDeckProblem({ deck: mega, owned, format: "BT5" })).toBeUndefined();
    expect(getCareerDeckProblem({ deck: mega, owned, format: "EX2" })).toEqual({
      problem: "banned",
      cardIds: ["BT5-109"],
    });
    const restricted = replaceCards("BT6-015", 2);
    expect(getCareerDeckProblem({ deck: restricted, owned, format: "EX1" })).toBeUndefined();
    expect(getCareerDeckProblem({ deck: restricted, owned, format: "EX2" })?.problem).toBe("banned");
  });

  it("refuses a set that did not exist in the era", () => {
    const deck = replaceCards("BT6-015", 1);
    expect(getCareerDeckProblem({ deck, owned: { ...starterCards, "BT6-015": 1 }, format: "BT5" })).toEqual({
      problem: "outside-pool",
      cardIds: ["BT6-015"],
    });
  });

  it("asks for fifty cards", () => {
    const deck = { ...starterDeck, mainDeck: starterDeck.mainDeck.slice(1) };
    expect(getCareerDeckProblem({ deck, owned: starterCards, format: "BT5" })?.problem).toBe("wrong-size");
  });
});

describe("career goals", () => {
  const play = { mainDeck: starterDeck.mainDeck, turnCount: 12, securityCount: 2 };

  it("checks turns, security and deck contents", () => {
    expect(isCareerGoalMet({ ...play, goal: { kind: "win-by-turn", amount: 12 } })).toBe(true);
    expect(isCareerGoalMet({ ...play, goal: { kind: "win-by-turn", amount: 11 } })).toBe(false);
    expect(isCareerGoalMet({ ...play, goal: { kind: "keep-security", amount: 3 } })).toBe(false);
    expect(isCareerGoalMet({ ...play, goal: { kind: "no-options" } })).toBe(false);
    expect(isCareerGoalMet({ ...play, mainDeck: ["ST1-03"], goal: { kind: "no-tamers" } })).toBe(true);
  });
});
