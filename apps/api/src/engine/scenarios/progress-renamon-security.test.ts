import { describe, expect, it } from "vitest";
import { setupScenario } from "#api/engine/testkit/scenario";
import { advance } from "#api/engine/testkit/advance";
import { settle } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import "#api/cards/index";

describe.each([
  { option: "ED01-10", renamon: "SD02-02", zone: "hand" },
  { option: "LM-028", renamon: "ST26-02", zone: "trash" },
])("Renamon played by $option during security checks", ({ option, renamon, zone }) => {
  it.each([
    { base: "ST25-04", evolution: "ST25-05", remaining: 1 },
    { base: "ST25-03", evolution: "ST25-04", remaining: 0 },
  ])(
    "leaves $remaining sources under $evolution with Kanata Hondo's protection",
    async ({ base, evolution, remaining }) => {
      const s = setupScenario(
        {
          name: "progress-renamon-security",
          turnSeat: 0,
          turnCount: 3,
          memory: 8,
          isFirstPlayersFirstTurn: false,
          board: {
            0: {
              battleArea: [
                { card: "ST25-06", as: "kanata" },
                { card: base, as: "attacker" },
              ],
              hand: [{ card: evolution, as: "evolution" }],
              deck: ["BT1-009", "BT1-009", "BT1-009"],
            },
            1: { [zone]: [renamon], security: [option, "BT1-009", "BT1-009", "BT1-009"], deck: ["BT1-009", "BT1-009"] },
          },
        },
        { autoSelectCards: true, autoAcceptOptional: true, autoOrderTriggers: true },
      );
      const turn = s.engine.runOneTurn();
      await advance(s.engine).waitForMainPhase(0);
      const attacker = s.perm("attacker");
      expect(
        s.engine.applyIntent(0, {
          type: "digivolve",
          permanentId: attacker.permanentId,
          instanceId: s.inst("evolution").instanceId,
        }),
      ).toEqual({ ok: true });
      await settle(
        () =>
          s.perm("kanata").isSuspended &&
          !s.state.pendingDecision &&
          observe(s.engine).isRestrictedByEffect(attacker, "beAffected", "Option"),
      );
      expect(attacker.stack.map((card) => card.cardId)).toEqual([base]);
      expect(
        s.engine.applyIntent(0, {
          type: "attack",
          attackerPermanentId: attacker.permanentId,
          target: { kind: "player" },
        }),
      ).toEqual({ ok: true });
      await settle(() => s.events.some((event) => event.kind === "attackEnded") && !s.state.pendingDecision);
      expect(s.events).toContainEqual(expect.objectContaining({ kind: "effectResolved", sourceCardId: renamon }));
      expect(attacker.stack).toHaveLength(remaining);
      s.engine.applyIntent(0, { type: "surrender" });
      await turn;
    },
  );
});
