import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { settle } from "#api/engine/testkit/harness";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import { expect, it } from "vitest";
import "#api/cards/index";

const deletesBattleOpponent = (filter: object) => ({
  trigger: "OnDeletion",
  actions: [{ kind: "Delete", target: { sourceRef: "battleOpponent", filter, count: 1 } }],
});

it.each([
  { left: "Tamer", under: "BT27-092", remaining: ["BT27-092"] },
  { left: "Digimon", under: "BT1-010", remaining: [] },
])("a custom card deletes its battle opponent only as a Digimon: Armor Purge leaves a $left", async (entry) => {
  const match = setupCustomScriptMatch({
    cards: { avenger: { dp: 6000, effects: [deletesBattleOpponent({})] } },
    board: ({ avenger }) => ({
      0: { battleArea: [{ card: avenger, as: "avenger" }] },
      1: { battleArea: [{ card: "BT27-048", as: "stegomon", under: [entry.under], suspended: true }] },
    }),
  });
  await match.ready();
  const attackerPermanentId = match.perm("avenger").permanentId;
  const target = { kind: "permanent" as const, permanentId: match.perm("stegomon").permanentId };
  expect(match.engine.applyIntent(0, { type: "attack", attackerPermanentId, target }).ok).toBe(true);
  await settle(() => match.state.players[0]!.battleArea.length === 0);
  await match.resolve();
  expect(match.state.players[1]!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual(entry.remaining);
});

it.each([
  { scope: "any Digimon", filter: {}, remaining: ["EX14-039"] },
  {
    scope: "an opponent's Digimon",
    filter: { controller: "opponent", kind: ["Digimon"] },
    remaining: ["EX14-059", "EX14-039"],
  },
])("a custom card follows its filter when two Digimon of its player battle: $scope", async ({ filter, remaining }) => {
  const match = setupCustomScriptMatch({
    cards: { avenger: { dp: 1000, effects: [deletesBattleOpponent(filter)] } },
    board: ({ avenger }) => ({
      0: {
        battleArea: [
          { card: "EX14-059", as: "lilithmon" },
          { card: avenger, as: "avenger" },
        ],
        hand: [{ card: "EX14-039", as: "tsukaimon" }],
      },
      1: { security: ["BT1-009"] },
    }),
  });
  await match.ready();
  await advance(match.engine).fire(EffectTiming.OnPlay, match.perm("lilithmon"));
  await settle(() => match.state.pendingDecision === undefined);
  await match.resolve();
  expect(match.state.players[0]!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual(remaining);
});
