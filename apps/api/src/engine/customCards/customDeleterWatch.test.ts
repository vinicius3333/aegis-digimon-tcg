import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import { expect, it } from "vitest";
import "#api/cards/index";

const watches = {
  kind: "SubTrigger",
  event: "onDeletionOf",
  sourceFilter: { controller: "opponent", kind: ["Digimon"] },
  fireCondition: {
    kind: "allOf",
    conditions: [{ kind: "triggerDeletedIsOpponent" }, { kind: "triggerDeleterIsSelf" }],
  },
  actions: [{ kind: "Draw", amount: 1, controller: "mine" }],
};
const deletes = {
  kind: "Delete",
  target: { filter: { controller: "opponent", kind: ["Digimon"] }, count: 1 },
};

it.each([
  { deleter: "its own effect", played: "watcher" as const, drawn: 1 },
  { deleter: "another Digimon's effect", played: "helper" as const, drawn: 0 },
])("counts a deletion by $deleter as $drawn for the watching Digimon", async ({ played, drawn }) => {
  const match = setupCustomScriptMatch({
    cards: {
      watcher: {
        playCost: 0,
        effects: [
          { trigger: "OnPlay", actions: [deletes] },
          { trigger: "AllTurns", actions: [watches] },
        ],
      },
      helper: { playCost: 0, effects: [{ trigger: "OnPlay", actions: [deletes] }] },
      other: { name: "Quiet Pebble" },
    },
    board: ({ watcher, helper, other }) => ({
      0: {
        battleArea: played === "helper" ? [{ card: watcher, as: "watching" }] : [],
        hand: [{ card: played === "helper" ? helper : watcher, as: "played" }],
        deck: [other, other],
      },
      1: { battleArea: [{ card: other, as: "victim" }] },
    }),
  });
  await match.play("played");
  expect(match.state.players[1]!.battleArea).toHaveLength(0);
  expect(match.state.players[0]!.hand).toHaveLength(drawn);
});
