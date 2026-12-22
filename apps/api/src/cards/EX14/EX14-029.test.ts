import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

const auto = { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true };

it.each([true, false])("Porcupamon pays a discard to grant Blocker and Retaliation (accept=%s)", async (accept) => {
  const s = setupEngine(
    { 0: { battleArea: [{ card: "EX14-029", as: "host" }], hand: ["BT1-009"] } },
    { ...auto, autoAcceptOptional: accept, autoDeclineOptional: !accept },
  );
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("host"));
  await settle();
  expect(observe(s.engine).hasKeyword(s.perm("host"), "Blocker")).toBe(accept);
  expect(observe(s.engine).hasKeyword(s.perm("host"), "Retaliation")).toBe(accept);
  expect(s.state.players[0]!.hand).toHaveLength(accept ? 0 : 1);
});

it("Porcupamon grants both keywords to the same chosen Digimon", async () => {
  const preferInstanceIds: string[] = [];
  const s = setupEngine(
    {
      0: {
        battleArea: [
          { card: "EX14-029", as: "host" },
          { card: "BT1-020", as: "ally" },
        ],
        hand: ["BT1-009"],
      },
    },
    { ...auto, preferInstanceIds },
  );
  preferInstanceIds.push(s.perm("ally").permanentId);
  await s.ready();
  await advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("host"));
  await settle();
  const keywords = (name: string) =>
    ["Blocker", "Retaliation"].map((keyword) => observe(s.engine).hasKeyword(s.perm(name), keyword));
  expect(keywords("ally")).toEqual([true, true]);
  expect(keywords("host")).toEqual([false, false]);
});

it("Porcupamon enters play after its security battle and has the Dark Animal trait", async () => {
  const s = setupEngine(
    { 0: { battleArea: [{ card: "BT1-020", as: "attacker" }] }, 1: { security: ["EX14-029"], hand: ["BT1-009"] } },
    auto,
  );
  await s.ready();
  expect(
    s.engine.applyIntent(0, {
      type: "attack",
      attackerPermanentId: s.perm("attacker").permanentId,
      target: { kind: "player" },
    }),
  ).toEqual({ ok: true });
  await settle();
  const [played] = s.state.players[1]!.battleArea;
  expect(played?.topCard.cardId).toBe("EX14-029");
  expect(observe(s.engine).hasEffectiveTrait(played!, "Dark Animal")).toBe(true);
  expect(observe(s.engine).hasKeyword(played!, "Retaliation")).toBe(true);
  expect(s.state.players[1]!.hand).toHaveLength(0);
});

it("Porcupamon redirects an attack from under a Digimon with Belphemon in its text", async () => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX14-030", as: "host", under: ["EX14-029"], dp: 20000 }],
        hand: ["BT1-009"],
        security: ["BT1-012"],
      },
      1: { battleArea: [{ card: "BT1-020", as: "attacker" }] },
    },
    auto,
  );
  s.state.turnSeat = 1;
  await s.ready();
  s.engine.applyIntent(1, {
    type: "attack",
    attackerPermanentId: s.perm("attacker").permanentId,
    target: { kind: "player" },
  });
  await settle();
  await advance(s.engine).finishAttack();
  expect(s.state.players[0]!.security).toHaveLength(1);
  expect(s.state.players[1]!.battleArea).toHaveLength(0);
});
