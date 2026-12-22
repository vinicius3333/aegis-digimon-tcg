import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

const auto = { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true };

it.each([true, false])("Astamon always suspends and only locks after a discard (accept=%s)", async (accept) => {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "EX14-030", as: "host" }], hand: ["BT1-009"] },
      1: { battleArea: [{ card: "BT1-087", as: "tamer" }] },
    },
    { ...auto, autoAcceptOptional: accept, autoDeclineOptional: !accept },
  );
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("host"));
  await settle();
  expect(s.perm("tamer").isSuspended).toBe(true);
  expect(observe(s.engine).isRestricted(s.perm("tamer"), "unsuspend")).toBe(accept);
  expect(s.state.players[0]!.hand).toHaveLength(accept ? 0 : 1);
  expect(observe(s.engine).hasKeyword(s.perm("host"), "Fortitude")).toBe(true);
});

it.each([
  { turnSeat: 1, trashedSeat: 0, digivolves: true },
  { turnSeat: 0, trashedSeat: 0, digivolves: false },
  { turnSeat: 1, trashedSeat: 1, digivolves: false },
] as const)(
  "Astamon digivolves for free only when its own hand is trashed on the opponent's turn ($turnSeat/$trashedSeat)",
  async ({ turnSeat, trashedSeat, digivolves }) => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "EX14-030", as: "host" }],
          hand: [{ card: "BT1-009", as: "discard0" }],
          trash: ["EX14-057"],
        },
        1: { hand: [{ card: "BT1-009", as: "discard1" }] },
      },
      auto,
    );
    s.state.turnSeat = turnSeat;
    s.state.memory = 2;
    await s.ready();
    await advance(s.engine).verb.trash([s.inst(`discard${trashedSeat}`).instanceId]);
    await settle();
    expect(s.perm("host").topCard.cardId).toBe(digivolves ? "EX14-057" : "EX14-030");
    expect(s.state.memory).toBe(2);
  },
);

it("Astamon's inherited effect plays one purple level 4 or lower Digimon once per opponent's turn", async () => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "BT1-020", as: "host", under: ["EX14-030"] }],
        hand: [
          { card: "BT1-009", as: "first" },
          { card: "BT1-009", as: "second" },
        ],
        trash: ["EX14-030", "BT1-009", "EX14-029", "EX14-027"],
      },
    },
    auto,
  );
  s.state.turnSeat = 1;
  await s.ready();
  await advance(s.engine).verb.trash([s.inst("first").instanceId]);
  await settle();
  const played = () => s.state.players[0]!.battleArea.map((permanent) => permanent.topCard.cardId);
  expect(played()).toHaveLength(2);
  expect(["EX14-029", "EX14-027"]).toContain(played()[1]);
  await advance(s.engine).verb.trash([s.inst("second").instanceId]);
  await settle();
  expect(played()).toHaveLength(2);
});
