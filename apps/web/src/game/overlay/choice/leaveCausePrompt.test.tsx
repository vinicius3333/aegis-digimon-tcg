// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import type { DecisionRequest } from "@aegis/shared";
import type { LeaveCause } from "@aegis/shared/protocol/LeaveCause";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DecisionPrompts } from "@/game/screen/layout/DecisionPrompts";
import { leaveCauseArrow } from "@/game/trackingArrow";
import { I18nProvider } from "@/i18n/I18nProvider";

beforeEach(() => localStorage.setItem("aegis.locale", "en"));
afterEach(cleanup);

const cause: LeaveCause = { sourceCardId: "EX13-023", sourcePermanentId: "perm-1", timing: "WhenDigivolving" };

function buildDecision(leaveCause: LeaveCause | undefined): DecisionRequest {
  return {
    decisionId: "protect",
    seat: 0,
    kind: "optional",
    promptText: "Use this effect?",
    sourceCardId: "EX13-057",
    options: { activationConfirmation: true, affectedPermanentIds: ["perm-4"], leaveCause },
  };
}

function renderPrompt(decision: DecisionRequest, answerOnBoard: boolean) {
  render(
    <I18nProvider>
      <DecisionPrompts
        decision={decision}
        answerOnBoard={answerOnBoard}
        permanents={[]}
        sourceCardId="EX13-057"
        candidates={[]}
        allowsPick={() => true}
        picks={[]}
        min={0}
        max={1}
        triggerDetails={[]}
        opponentSecurityCount={5}
        onTogglePick={vi.fn<() => void>()}
        onRespond={vi.fn<() => void>()}
        onOpenDialog={vi.fn<() => void>()}
      />
    </I18nProvider>,
  );
}

it.each([false, true])("leaves the cause to the arrow instead of the prompt text (on board: %s)", (answerOnBoard) => {
  renderPrompt(buildDecision(cause), answerOnBoard);
  expect(screen.getByRole("dialog").textContent).not.toContain("UlforceVeedramon");
});

it("keeps one arrow from the removing effect to the endangered Digimon across repeated prompts", () => {
  const first = leaveCauseArrow({ decision: buildDecision(cause), viewerSeat: 0 });
  const second = leaveCauseArrow({
    decision: { ...buildDecision(cause), decisionId: "protect-again" },
    viewerSeat: 0,
  });
  expect(first).toMatchObject({
    kind: "effect",
    from: { permanentId: "perm-1" },
    to: [{ kind: "permanent", permanentId: "perm-4" }],
  });
  expect(second).toEqual(first);
});

it("draws no arrow without a source on the field or for the other player", () => {
  expect(leaveCauseArrow({ decision: buildDecision(undefined), viewerSeat: 0 })).toBeNull();
  expect(leaveCauseArrow({ decision: buildDecision({ sourceCardId: "EX13-023" }), viewerSeat: 0 })).toBeNull();
  expect(leaveCauseArrow({ decision: buildDecision(cause), viewerSeat: 1 })).toBeNull();
});
