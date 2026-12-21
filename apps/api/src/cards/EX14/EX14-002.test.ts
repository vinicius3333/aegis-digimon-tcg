import { expect, it } from "vitest";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

function prepare(redirectTarget: string) {
  return setupEngine(
    {
      0: {
        battleArea: [
          { card: "BT1-071", as: "host", under: ["EX14-002"] },
          { card: redirectTarget, as: "blocker", suspended: true },
        ],
        security: ["BT1-009", "BT1-010"],
      },
      1: { battleArea: [{ card: "BT1-080", as: "attacker" }] },
    },
    { autoAcceptOptional: true, autoSelectCards: true, autoOrderTriggers: true },
  );
}

async function attackPlayer(s: ReturnType<typeof prepare>) {
  s.state.turnSeat = 1;
  await s.ready();
  expect(
    s.engine.applyIntent(1, {
      type: "attack",
      attackerPermanentId: s.perm("attacker").permanentId,
      target: { kind: "player" },
    }),
  ).toEqual({ ok: true });
  await settle(() => s.state.pendingDecision === undefined && s.perm("attacker").isSuspended);
}

it("Tsunomon redirects an opponent's attack to a suspended Beast Digimon", async () => {
  const s = prepare("EX14-028");
  await attackPlayer(s);
  expect(s.state.players[0]!.security).toHaveLength(2);
  expect(s.state.players[0]!.battleArea.map((permanent) => permanent.topCard.cardId)).not.toContain("EX14-028");
});

it("Tsunomon does not redirect to a suspended Digimon without a listed trait", async () => {
  const s = prepare("BT1-065");
  await attackPlayer(s);
  expect(s.state.players[0]!.security).toHaveLength(1);
});
