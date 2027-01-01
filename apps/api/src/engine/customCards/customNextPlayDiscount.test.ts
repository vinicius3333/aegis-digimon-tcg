import { CardKind } from "@aegis/shared/schema/enums";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import { advance } from "#api/engine/testkit/advance";
import { describe, expect, it } from "vitest";
import "#api/cards/index";

const discount = {
  kind: "Replacement",
  event: "wouldBePlayed",
  mode: "reduceCost",
  amount: 2,
  sourceFilter: { kind: ["Digimon"], controller: "mine" },
  duration: "forTheTurn",
  consumeOnActivate: true,
};

function setupDiscount() {
  const match = setupCustomScriptMatch({
    memory: 10,
    cards: {
      source: { playCost: 0, effects: [{ trigger: "OnPlay", actions: [discount] }] },
      digimon: { playCost: 3 },
      tamer: { kind: CardKind.Tamer, dp: undefined, level: undefined, playCost: 3 },
    },
    board: ({ source, digimon, tamer }) => ({
      0: {
        hand: [
          { card: source, as: "source" },
          { card: digimon, as: "first" },
          { card: digimon, as: "second" },
          { card: tamer, as: "tamer" },
        ],
      },
    }),
  });
  const pay = async (alias: string): Promise<number> => {
    const before = match.state.memory;
    await match.play(alias);
    return before - match.state.memory;
  };
  return { match, pay };
}

it("lets a player with little memory play the Digimon it pays for", async () => {
  const { match, pay } = setupDiscount();
  await pay("source");
  match.state.memory = -9;
  expect(match.engine.applyIntent(0, { type: "playCard", instanceId: match.inst("tamer").instanceId }).ok).toBe(false);
  expect(await pay("first")).toBe(1);
});

describe("a discount for the next Digimon played this turn", () => {
  it("reduces one Digimon and then ends", async () => {
    const { pay } = setupDiscount();
    expect([await pay("source"), await pay("first"), await pay("second")]).toEqual([0, 1, 3]);
  });

  it("waits while another kind of card is played", async () => {
    const { pay } = setupDiscount();
    expect([await pay("source"), await pay("tamer"), await pay("first")]).toEqual([0, 3, 1]);
  });

  it("ends with the turn", async () => {
    const { match, pay } = setupDiscount();
    await pay("source");
    advance(match.engine).ledgers.subTriggers.sweepExpired(0);
    expect(await pay("first")).toBe(3);
  });
});
