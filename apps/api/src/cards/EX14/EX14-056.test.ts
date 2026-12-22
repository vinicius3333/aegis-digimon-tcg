import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

const auto = { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true };

it.each([true, false])("Sleep Mode places Rage Mode on top to stop attacks and effects (accept=%s)", async (accept) => {
  const s = setupEngine(
    { 0: { battleArea: [{ card: "EX14-056", as: "host", under: ["EX14-030"] }], trash: ["EX14-057"] } },
    { ...auto, autoAcceptOptional: accept, autoDeclineOptional: !accept },
  );
  await s.ready();
  await advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("host"));
  await settle();
  expect(s.perm("host").stack.map((card) => card.cardId)).toEqual(accept ? ["EX14-030", "EX14-057"] : ["EX14-030"]);
  expect(observe(s.engine).isRestricted(s.perm("host"), "attack")).toBe(accept);
  expect(observe(s.engine).hasRestriction(s.perm("host"), "beAffected")).toBe(accept);
});

it("Sleep Mode survives one deletion a turn for two cards and suspends every opposing Digimon", async () => {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "EX14-056", as: "host" }], hand: Array(4).fill("BT1-009") },
      1: {
        battleArea: [
          { card: "BT1-020", as: "one" },
          { card: "BT1-009", as: "two" },
          { card: "BT1-087", as: "tamer" },
        ],
      },
    },
    auto,
  );
  s.state.turnSeat = 1;
  await s.ready();
  const { permanentId } = s.perm("host");
  await advance(s.engine).verb.deletePermanent([permanentId]);
  await settle();
  expect(s.state.players[0]!.battleArea).toHaveLength(1);
  expect(s.state.players[0]!.hand).toHaveLength(2);
  expect(["one", "two", "tamer"].map((name) => s.perm(name).isSuspended)).toEqual([true, true, false]);
  await advance(s.engine).verb.deletePermanent([permanentId]);
  await settle();
  expect(s.state.players[0]!.battleArea).toHaveLength(0);
  expect(s.state.players[0]!.hand).toHaveLength(2);
});

it("Sleep Mode cannot prevent its deletion with one card in hand", async () => {
  const s = setupEngine({ 0: { battleArea: [{ card: "EX14-056", as: "host" }], hand: ["BT1-009"] } }, auto);
  await s.ready();
  await advance(s.engine).verb.deletePermanent([s.perm("host").permanentId]);
  await settle();
  expect(s.state.players[0]!.battleArea).toHaveLength(0);
  expect(s.state.players[0]!.hand).toHaveLength(1);
});

it.each([
  { turnSeat: 0, accept: true },
  { turnSeat: 1, accept: false },
] as const)(
  "Sleep Mode leaves Digimon unsuspended (turnSeat=$turnSeat, accept=$accept)",
  async ({ turnSeat, accept }) => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "EX14-056", as: "host" }], hand: [{ card: "BT1-009", as: "discard" }] },
        1: { battleArea: [{ card: "BT1-020", as: "rival" }] },
      },
      { ...auto, autoAcceptOptional: accept, autoDeclineOptional: !accept },
    );
    s.state.turnSeat = turnSeat;
    await s.ready();
    await advance(s.engine).verb.trash([s.inst("discard").instanceId]);
    await settle();
    expect(s.perm("rival").isSuspended).toBe(false);
  },
);

it.each([true, false])("Sleep Mode needs three Sloth levels for Assembly -5 (valid=%s)", async (valid) => {
  const materials = valid ? ["EX14-027", "EX14-029", "EX14-030"] : ["EX14-027", "EX14-027", "EX14-030"];
  const s = setupEngine(
    { 0: { hand: [{ card: "EX14-056", as: "mega" }], trash: materials.map((card, i) => ({ card, as: `mat${i}` })) } },
    auto,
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
  await settle();
  expect(s.state.memory).toBe(valid ? 4 : 10);
  expect(s.state.players[0]!.battleArea[0]?.stack.length ?? 0).toBe(valid ? 3 : 0);
});
