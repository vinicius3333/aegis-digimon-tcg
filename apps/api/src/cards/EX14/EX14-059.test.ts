import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it("Lilithmon plays a Lust card, has 2 Digimon battle, then trashes the top security on the deletion", async () => {
  const preferred: string[] = [];
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX14-059", as: "host" }],
        hand: [{ card: "EX14-052", as: "tooCostly" }],
        trash: [
          { card: "BT1-087", as: "tamer" },
          { card: "BT1-009", as: "offTrait" },
          { card: "EX14-039", as: "tsukaimon" },
        ],
        deck: ["BT1-010", "BT1-011", "BT1-012"],
      },
      1: { battleArea: [{ card: "BT1-013", as: "rival" }], security: ["BT1-009", "BT1-010"] },
    },
    {
      autoSelectCards: true,
      autoAcceptOptional: true,
      autoOrderCards: true,
      autoChooseOption: true,
      preferInstanceIds: preferred,
    },
  );
  preferred.push(s.perm("host").permanentId, s.perm("rival").permanentId);
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("host"));
  await settle(() => s.state.pendingDecision === undefined && s.state.players[1]!.security.length === 1);
  expect(s.state.players[0]!.battleArea.map((p) => p.topCard.cardId)).toEqual(["EX14-059", "EX14-039"]);
  expect(s.state.players[1]!.battleArea).toHaveLength(0);
  expect(s.state.players[1]!.security).toHaveLength(1);
});

it("Lilithmon ignores Digimon played without an effect", async () => {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "EX14-059", as: "host" }], hand: [{ card: "BT1-009", as: "plain" }] },
      1: { battleArea: [{ card: "BT1-013", as: "rival" }], security: ["BT1-009"] },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoChooseOption: true },
  );
  s.state.memory = 10;
  await s.ready();
  expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("plain").instanceId }).ok).toBe(true);
  await settle(() => s.state.pendingDecision === undefined);
  expect(s.state.players[1]!.battleArea).toHaveLength(1);
  expect(s.state.players[1]!.security).toHaveLength(1);
});

it("Lilithmon's Counter plays a Lust card from hand", async () => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX14-059", as: "host" }],
        hand: [{ card: "EX14-039", as: "tsukaimon" }],
        deck: ["BT1-010"],
      },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnCounterTiming, s.perm("host"));
  await settle(() => s.state.pendingDecision === undefined);
  expect(s.events.some((event) => event.kind === "cardPlayed")).toBe(true);
  expect(s.state.players[0]!.hand).toHaveLength(0);
});

it.each([true, false])(
  "Lilithmon requires three Lust cards with different levels for Assembly -5 (valid=%s)",
  async (valid) => {
    const materials = valid ? ["EX14-039", "EX14-044", "EX14-052"] : ["EX14-039", "EX14-039", "EX14-052"];
    const s = setupEngine(
      { 0: { hand: [{ card: "EX14-059", as: "mega" }], trash: materials.map((card, i) => ({ card, as: `mat${i}` })) } },
      { autoSelectCards: true, autoAcceptOptional: false, autoOrderCards: true, autoChooseOption: true },
    );
    s.state.memory = 10;
    await s.ready();
    expect(
      s.engine.applyIntent(0, {
        type: "playCard",
        instanceId: s.inst("mega").instanceId,
        assembly: { materialInstanceIds: materials.map((_, i) => s.inst(`mat${i}`).instanceId) },
      }).ok,
    ).toBe(valid);
    await settle(() => s.state.pendingDecision === undefined);
    expect(s.state.memory).toBe(valid ? 3 : 10);
    expect(s.state.players[0]!.battleArea[0]?.stack.length ?? 0).toBe(valid ? 3 : 0);
  },
);
