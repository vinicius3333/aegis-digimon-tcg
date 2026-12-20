import { expect, it } from "vitest";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it("Tsukaimon adds a Lilithmon text card and a Wizard card, bottoms the rest, then trashes one", async () => {
  const s = setupEngine(
    {
      0: {
        hand: [{ card: "EX14-039", as: "tsukaimon" }],
        deck: [
          { card: "EX14-059", as: "lilithmon" },
          { card: "EX14-043", as: "wizard" },
          { card: "BT1-009", as: "miss" },
          { card: "BT1-010", as: "sentinel" },
        ],
      },
    },
    { autoSelectCards: true, autoOrderCards: true, autoAcceptOptional: true },
  );
  s.state.memory = 3;
  await s.ready();
  expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("tsukaimon").instanceId }).ok).toBe(true);
  await settle(() => s.state.pendingDecision === undefined && s.state.players[0]!.trash.length === 1);
  const kept = [...s.state.players[0]!.hand, ...s.state.players[0]!.trash].map((card) => card.instanceId).sort();
  expect(kept).toEqual([s.inst("lilithmon").instanceId, s.inst("wizard").instanceId].sort());
  expect(s.state.players[0]!.hand).toHaveLength(1);
  expect(s.state.players[0]!.deck.map((card) => card.instanceId)).toEqual([
    s.inst("sentinel").instanceId,
    s.inst("miss").instanceId,
  ]);
});

it.each([
  { host: "EX14-052", stays: true },
  { host: "BT1-020", stays: false },
])("Tsukaimon keeps a Lust or Fallen Angel host by deleting another Digimon ($host)", async ({ host, stays }) => {
  const s = setupEngine(
    {
      0: {
        battleArea: [
          { card: host, as: "host", under: ["EX14-039"] },
          { card: "BT1-009", as: "fodder" },
        ],
      },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoChooseOption: true },
  );
  await s.ready();
  const hostId = s.perm("host").permanentId;
  advance(s.engine).verb.enterEffectResolution(1, ["Digimon"]);
  await advance(s.engine).verb.deletePermanent([hostId], "byEffect");
  advance(s.engine).verb.leaveEffectResolution();
  await settle(() => s.state.pendingDecision === undefined);
  expect(s.state.players[0]!.battleArea.map((permanent) => permanent.topCard.cardId)).toEqual(
    stays ? [host] : ["BT1-009"],
  );
});

it("Tsukaimon does not prevent a leave caused by your own effect", async () => {
  const s = setupEngine(
    { 0: { battleArea: [{ card: "EX14-052", as: "host", under: ["EX14-039"] }, { card: "BT1-009" }] } },
    { autoSelectCards: true, autoAcceptOptional: true, autoChooseOption: true },
  );
  await s.ready();
  advance(s.engine).verb.enterEffectResolution(0, ["Digimon"]);
  await advance(s.engine).verb.deletePermanent([s.perm("host").permanentId], "byEffect");
  advance(s.engine).verb.leaveEffectResolution();
  await settle(() => s.state.pendingDecision === undefined);
  expect(s.state.players[0]!.battleArea.map((permanent) => permanent.topCard.cardId)).toEqual(["BT1-009"]);
});
