import { expect, it } from "vitest";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { effectiveSubstringOnlyNames } from "@aegis/shared/cards/effectiveNames";
import { EffectTiming } from "@aegis/shared/schema/enums";
import "#api/cards/index";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupScenario } from "#api/engine/testkit/scenario";
import { settle } from "#api/engine/testkit/harness";
import type { BoardSpec } from "#api/engine/scenario/types";

function prepare(board: BoardSpec, preferred: string[] = []) {
  return setupScenario(
    { board, memory: 9, turnSeat: 0, turnCount: 4, isFirstPlayersFirstTurn: false },
    {
      autoAcceptOptional: true,
      autoSelectCards: true,
      autoChooseOption: true,
      preferInstanceIds: preferred,
      declinePrompts: ["Arts Digivolve"],
    },
  );
}

it("unsuspends a Digimon, pays a face-down Tamer card and locks a Tamer once per turn", async () => {
  const preferred: string[] = [];
  const s = prepare(
    {
      0: {
        battleArea: [
          { card: "EX14-019", as: "zeed" },
          { card: "BT1-020", as: "tired", suspended: true },
          {
            card: "BT1-085",
            as: "tamer",
            under: [
              { card: "BT1-009", faceUp: false },
              { card: "BT1-010", faceUp: false },
            ],
          },
        ],
      },
      1: { battleArea: [{ card: "BT1-020" }, { card: "BT1-085", as: "rival" }] },
    },
    preferred,
  );
  preferred.push(s.perm("tired").topCard.instanceId, s.perm("rival").topCard.instanceId);
  await s.ready();
  await advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("zeed"));
  expect(s.perm("tired").isSuspended).toBe(false);
  expect(s.perm("tamer").stack.map((card) => card.cardId)).toEqual(["BT1-010"]);
  expect(observe(s.engine).isRestricted(s.perm("rival").permanentId, "suspend")).toBe(true);

  s.perm("tired").isSuspended = true;
  await advance(s.engine).fireForPermanent(EffectTiming.OnUseAttack, s.perm("zeed"), {
    attackerPermanentId: s.perm("zeed").permanentId,
  });
  expect(s.perm("tired").isSuspended).toBe(true);
  expect(s.perm("tamer").stack).toHaveLength(1);
});

it("has Alliance and Blocker and is treated as including Gaogamon in its name", async () => {
  const s = prepare({ 0: { battleArea: [{ card: "EX14-019", as: "zeed" }] } });
  await s.ready();
  expect(observe(s.engine).hasKeyword(s.perm("zeed"), "Alliance")).toBe(true);
  expect(observe(s.engine).hasKeyword(s.perm("zeed"), "Blocker")).toBe(true);
  expect(effectiveSubstringOnlyNames(getCardDefinition("EX14-019")!)).toEqual(["Gaogamon"]);
});

it("uses Zeed Cannon to strip one Digimon and bottom-deck the one with the fewest sources", async () => {
  const preferred: string[] = [];
  const s = prepare(
    {
      0: {
        battleArea: [{ card: "EX14-013" }],
        hand: [{ card: "EX14-019", as: "option" }],
        deck: ["BT1-009", "BT1-010"],
      },
      1: {
        battleArea: [
          { card: "BT1-020", as: "stripped", under: ["BT1-009", "BT1-010", "BT1-011"] },
          { card: "BT1-020", as: "kept", under: ["BT1-009"] },
        ],
      },
    },
    preferred,
  );
  preferred.push(s.perm("stripped").topCard.instanceId);
  await s.ready();
  const strippedCard = s.perm("stripped").topCard.instanceId;
  const loop = s.engine.startTurnLoop();
  await advance(s.engine).waitForMainPhase(0);
  expect(
    s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId, useAs: "option" }),
  ).toEqual({ ok: true });
  await settle(() => s.state.players[0]!.trash.some((card) => card.cardId === "EX14-019"));
  expect(s.state.players[1]!.battleArea.map((permanent) => permanent.stack.length)).toEqual([1]);
  expect(s.state.players[1]!.deck.at(-1)?.instanceId).toBe(strippedCard);
  expect(s.state.players[1]!.trash).toHaveLength(3);
  expect(s.state.memory).toBe(2);
  s.engine.applyIntent(0, { type: "surrender" });
  await loop;
});

it("uses the revealed security copy for free", async () => {
  const s = prepare({
    0: { battleArea: [{ card: "EX14-013" }], security: [{ card: "EX14-019", as: "security", faceUp: true }] },
    1: { battleArea: [{ card: "BT1-020", as: "target" }] },
  });
  await s.ready();
  await advance(s.engine).fireForInstance(EffectTiming.Security, s.inst("security"));
  expect(s.state.players[1]!.battleArea).toHaveLength(0);
  expect(s.state.memory).toBe(9);
});

it("uses Zeed Cannon from security with only a yellow TERMINAL Tamer", async () => {
  const s = prepare({
    0: { deck: ["BT1-009", "BT1-009"], battleArea: [{ card: "BT1-009", as: "attacker", under: ["BT1-010"] }] },
    1: { battleArea: ["EX14-069"], security: ["EX14-019"] },
  });
  const turn = s.engine.runOneTurn();
  await advance(s.engine).waitForMainPhase(0);
  expect(
    s.engine.applyIntent(0, {
      type: "attack",
      attackerPermanentId: s.perm("attacker").permanentId,
      target: { kind: "player" },
    }),
  ).toEqual({ ok: true });
  await settle(() => s.events.some((event) => event.kind === "attackEnded") && !s.state.pendingDecision);
  expect(s.state.players[0]!.deck.at(-1)?.instanceId).toBe(s.inst("attacker").instanceId);
  expect(s.state.players[0]!.trash.map((card) => card.cardId)).toEqual(["BT1-010"]);
  s.engine.applyIntent(0, { type: "surrender" });
  await turn;
});

it("uses Zeed Cannon on deletion with only a yellow TERMINAL Tamer", async () => {
  const s = prepare({
    0: { battleArea: [{ card: "EX14-019", as: "zeed" }, "EX14-069"] },
    1: { battleArea: [{ card: "BT1-009", as: "target" }] },
  });
  await s.ready();
  await advance(s.engine).verb.deletePermanent([s.perm("zeed").permanentId]);
  expect(s.state.players[1]!.deck.at(-1)?.instanceId).toBe(s.inst("target").instanceId);
});
