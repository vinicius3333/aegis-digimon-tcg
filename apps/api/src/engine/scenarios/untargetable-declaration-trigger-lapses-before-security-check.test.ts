import { describe, expect, it } from "vitest";
import { setupScenario } from "#api/engine/testkit/scenario";
import { advance } from "#api/engine/testkit/advance";
import { settle } from "#api/engine/testkit/harness";
import { scenarioReferences } from "#api/engine/scenario/fixture";
import fixture from "#api/engine/scenarios/untargetable-declaration-trigger-lapses-before-security-check.fixture";
import "#api/cards/AD1/AD1-016";
import "#api/cards/AD1/AD1-021";
import "#api/cards/EX14/EX14-014";
import "#api/cards/LM/LM-032";

describe("a suspension trigger without a target when the attack is declared", () => {
  it("cannot delete a Digimon that the security check plays afterwards", async () => {
    const s = setupScenario(fixture, {
      autoAcceptOptional: true,
      autoSelectCards: true,
      autoChooseOption: true,
      autoOrderTriggers: true,
      preferInstanceIds: [scenarioReferences(fixture).instanceId("marcus")],
    });
    const loop = s.engine.startTurnLoop();
    try {
      await advance(s.engine).waitForMainPhase(0);
      advance(s.engine).endMainPhaseIfOpen(0);
      await settle(() => s.state.turnSeat === 1);

      expect(s.events.some((event) => event.kind === "securityChecked" && event.revealedCardId === "LM-032")).toBe(
        true,
      );
      expect(
        s.events.filter((event) => event.kind === "effectTriggered" && event.sourceCardId === "AD1-016"),
      ).toHaveLength(0);
      expect(s.state.players[1]!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual(["EX14-014"]);
      expect(
        s.events.filter((event) => event.kind === "effectHadNoEffect" && event.sourceCardId === "AD1-016"),
      ).toHaveLength(1);
    } finally {
      s.engine.applyIntent(0, { type: "surrender" });
      await loop;
    }
  });
});
