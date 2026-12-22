import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

const auto = { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true };
it.each([
  ["EX14-029", true],
  ["BT13-109", true],
  ["BT1-014", false],
])("Phascomon adds %s from the top three (matches=%s), then discards either way", async (candidate, matches) => {
  const s = setupEngine(
    {
      0: {
        hand: [{ card: "EX14-027", as: "rookie" }, "BT1-010"],
        deck: ["BT1-009", candidate, "BT1-020", "BT1-011"],
      },
    },
    auto,
  );
  s.state.memory = 6;
  await s.ready();
  expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("rookie").instanceId })).toEqual({ ok: true });
  await settle();
  const player = s.state.players[0]!;
  expect(player.hand.map((card) => card.cardId)).toEqual(matches ? [candidate] : []);
  expect(player.trash.map((card) => card.cardId)).toEqual(["BT1-010"]);
  expect(player.deck[0]?.cardId).toBe("BT1-011");
  expect(player.deck).toHaveLength(matches ? 3 : 4);
});

it("Phascomon searches when it moves out of the breeding area", async () => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX14-027", as: "host" }],
        hand: ["BT1-010"],
        deck: ["EX14-030", "BT1-009", "BT1-011"],
      },
    },
    auto,
  );
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnMove, s.perm("host"));
  await settle();
  expect(s.state.players[0]!.hand.map((card) => card.cardId)).toEqual(["EX14-030"]);
  expect(s.state.players[0]!.trash.map((card) => card.cardId)).toEqual(["BT1-010"]);
});

async function attackPlayer({ host, accept }: { host: string; accept: boolean }) {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: host, as: "host", under: ["EX14-027"], dp: 20000 }],
        hand: ["BT1-009", "BT1-010", "BT1-011"],
        security: ["BT1-012", "BT1-012", "BT1-012"],
      },
      1: {
        battleArea: [
          { card: "BT1-020", as: "first" },
          { card: "BT1-020", as: "second" },
        ],
      },
    },
    { ...auto, autoAcceptOptional: accept, autoDeclineOptional: !accept },
  );
  s.state.turnSeat = 1;
  s.state.memory = 5;
  await s.ready();
  const attack = async (name: string) => {
    expect(
      s.engine.applyIntent(1, {
        type: "attack",
        attackerPermanentId: s.perm(name).permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await settle();
    await advance(s.engine).finishAttack();
  };
  return { s, attack };
}

it("Phascomon redirects one attack a turn to a Digimon with Belphemon in its text", async () => {
  const { s, attack } = await attackPlayer({ host: "EX14-057", accept: true });
  await attack("first");
  expect(s.state.players[1]!.battleArea).toHaveLength(1);
  expect(s.state.players[0]!.security).toHaveLength(3);
  expect(s.state.players[0]!.hand).toHaveLength(2);
  await attack("second");
  expect(s.state.players[0]!.security).toHaveLength(2);
  expect(s.state.players[0]!.hand).toHaveLength(2);
});

it("Phascomon keeps the attack target and the hand when declined", async () => {
  const { s, attack } = await attackPlayer({ host: "EX14-057", accept: false });
  await attack("first");
  expect(s.state.players[0]!.security).toHaveLength(2);
  expect(s.state.players[0]!.hand).toHaveLength(3);
});

it("Phascomon can pay the discard under a Digimon without Belphemon in its text but does not redirect", async () => {
  const { s, attack } = await attackPlayer({ host: "BT1-020", accept: true });
  await attack("first");
  expect(s.state.players[0]!.security).toHaveLength(2);
  expect(s.state.players[0]!.hand).toHaveLength(2);
});
