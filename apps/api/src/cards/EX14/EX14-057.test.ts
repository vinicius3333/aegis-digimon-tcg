import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

const auto = { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true };

it.each([
  { handSize: 6, boosted: true },
  { handSize: 7, boosted: false },
])(
  "Rage Mode boosts with $handSize cards in hand ($boosted) and returns a suspended Digimon anyway",
  async ({ handSize, boosted }) => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "EX14-057", as: "host" }], hand: Array(handSize).fill("BT1-009") },
        1: {
          battleArea: [
            { card: "BT1-020", as: "active" },
            { card: "BT1-014", as: "suspended", suspended: true },
          ],
          deck: ["BT1-009"],
        },
      },
      { ...auto, autoAcceptOptional: false, autoDeclineOptional: true },
    );
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnStartMainPhase, s.perm("host"));
    await settle();
    expect(s.perm("host").currentDP).toBe(boosted ? 17000 : 14000);
    expect(observe(s.engine).keywordAmount(s.perm("host"), "SecurityAttack")).toBe(boosted ? 1 : 0);
    expect(s.state.players[1]!.battleArea.map((permanent) => permanent.topCard.cardId)).toEqual(["BT1-020"]);
    expect(s.state.players[1]!.deck.at(-1)?.cardId).toBe("BT1-014");
  },
);

it.each([EffectTiming.OnPlay, EffectTiming.WhenDigivolving, EffectTiming.OnUseAttack])(
  "Rage Mode may battle an unsuspended Digimon on timing %s",
  async (timing) => {
    const s = setupEngine(
      { 0: { battleArea: [{ card: "EX14-057", as: "host" }] }, 1: { battleArea: [{ card: "BT1-020", as: "rival" }] } },
      auto,
    );
    await s.ready();
    await advance(s.engine).fireForPermanent(timing, s.perm("host"), {
      attackerPermanentId: s.perm("host").permanentId,
    });
    await settle();
    expect(s.state.players[1]!.battleArea).toHaveLength(0);
    expect(observe(s.engine).hasPierce(s.perm("host"))).toBe(true);
    expect(observe(s.engine).hasKeyword(s.perm("host"), "Fortitude")).toBe(true);
  },
);

it("Rage Mode keeps the boost gained on the opponent's turn until its own turn ends", async () => {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "EX14-057", as: "host" }], deck: Array(6).fill("BT1-009") },
      1: { deck: Array(6).fill("BT1-009") },
    },
    { ...auto, autoAcceptOptional: false, autoDeclineOptional: true },
  );
  s.state.turnSeat = 1;
  s.state.memory = 3;
  await s.ready();
  await advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("host"));
  await settle();
  await advance(s.engine).runTurn(1);
  expect(s.perm("host").currentDP).toBe(17000);
});

it("Rage Mode under Sleep Mode is trashed and digivolved into, including when it is the only copy", async () => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX14-056", as: "host", under: ["EX14-030", { card: "EX14-057", as: "rage" }] }],
        hand: [{ card: "BT1-009", as: "discard" }],
      },
      1: { battleArea: [{ card: "BT1-020", as: "rival" }], deck: ["BT1-009"] },
    },
    auto,
  );
  s.state.turnSeat = 1;
  s.state.memory = 2;
  await s.ready();
  await advance(s.engine).verb.trash([s.inst("discard").instanceId]);
  await settle();
  expect(s.perm("host").topCard.instanceId).toBe(s.inst("rage").instanceId);
  expect(s.perm("host").stack.map((card) => card.cardId)).toEqual(["EX14-030", "EX14-056"]);
  expect(s.state.players[1]!.battleArea).toHaveLength(0);
  expect(s.state.memory).toBe(2);
});

it.each([
  { turnSeat: 0, accept: true },
  { turnSeat: 1, accept: false },
] as const)("Rage Mode stays under Sleep Mode (turnSeat=$turnSeat, accept=$accept)", async ({ turnSeat, accept }) => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX14-056", as: "host", under: ["EX14-057"] }],
        hand: [{ card: "BT1-009", as: "discard" }],
        trash: ["EX14-057"],
      },
    },
    { ...auto, autoAcceptOptional: accept, autoDeclineOptional: !accept },
  );
  s.state.turnSeat = turnSeat;
  await s.ready();
  await advance(s.engine).verb.trash([s.inst("discard").instanceId]);
  await settle();
  expect(s.perm("host").topCard.cardId).toBe("EX14-056");
  expect(s.perm("host").stack).toHaveLength(1);
});
