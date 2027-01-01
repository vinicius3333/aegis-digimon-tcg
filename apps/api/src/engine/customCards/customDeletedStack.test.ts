import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import { expect, it } from "vitest";
import "#api/cards/index";

const mine = { filter: { controller: "mine", kind: ["Digimon"] }, count: "all" };
const draws = { kind: "Draw", amount: 1, controller: "mine" };
const playsFromStack = {
  kind: "PlayWithoutCost",
  target: {
    filter: { controller: "mine", nameOrTrait: [{ tokens: ["Harbormon"], match: "nameExact" }] },
    count: 1,
  },
  fromOwnDigivolutionStack: true,
  from: ["digivolutionCards"],
  payCost: false,
};

function setupDeletion(effect: object) {
  return setupCustomScriptMatch({
    cards: {
      source: { playCost: 0, effects: [{ trigger: "OnPlay", actions: [{ kind: "Delete", target: mine }] }] },
      carrier: { name: "Harbor Whale", level: 4, effects: [{ trigger: "OnDeletion", ...effect }] },
      harbormon: { name: "Harbormon", level: 3 },
      other: { name: "Quiet Pebble", level: 3 },
    },
    board: ({ source, carrier, harbormon, other }) => ({
      0: {
        battleArea: [
          { card: carrier, as: "carrier", under: [other, harbormon] },
          { card: carrier, as: "empty" },
          { card: other, as: "neighbor", under: [harbormon] },
        ],
        hand: [{ card: source, as: "source" }],
        trash: [harbormon],
        deck: [other, other, other],
      },
    }),
  });
}

it("plays a card from under the deleted Digimon, not from another stack or the trash", async () => {
  const match = setupDeletion({ actions: [playsFromStack] });
  const [, own] = match.perm("carrier").stack;
  await match.play("source");
  const { battleArea, trash } = match.state.players[0]!;
  expect(battleArea.map((permanent) => permanent.topCard?.instanceId)).toEqual([own?.instanceId]);
  expect(trash.filter((card) => card.cardId === match.cardIds.harbormon)).toHaveLength(2);
});

it.each([
  { kind: "selfHadDigivolutionCards" },
  {
    kind: "triggerDeletedStackMatchesFilter",
    filter: { nameOrTrait: [{ tokens: ["Harbormon"], match: "nameExact" }] },
  },
])("asks only the deleted Digimon itself about its digivolution cards: $kind", async (condition) => {
  const match = setupDeletion({ actions: [{ ...draws, condition }] });
  await match.play("source");
  expect(match.state.players[0]!.hand).toHaveLength(1);
});
