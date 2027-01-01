import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { MatchReplay } from "@aegis/shared/replays";
import type { ReplayDecisionOption } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import { I18nProvider } from "@/i18n/I18nProvider";
import { ReplayDecisionList } from "@/replays/analysis/ReplayDecisionList";

afterEach(cleanup);

function renderChoice(option: ReplayDecisionOption) {
  const replay = {
    players: ["Player 0", "Player 1"],
    frames: [{ state: { turnCount: 1 } }],
    decisions: [{ frameIndex: 0, inputIndex: 0, seat: 0, turn: 1, context: "effect", options: [option], chosen: [0] }],
  } as unknown as MatchReplay;
  render(
    <I18nProvider>
      <ReplayDecisionList
        replay={replay}
        index={0}
        onSeek={vi.fn<() => void>()}
        onShowLine={vi.fn<() => Promise<void>>()}
      />
    </I18nProvider>,
  );
}

it("does not claim that a blind pick among hidden cards was the only option", () => {
  renderChoice({ action: "selectCard" });
  expect(screen.getByText("a hidden card")).toBeTruthy();
  expect(screen.queryByText("This was the only option.")).toBeNull();
});

it("says when the player had a single option", () => {
  renderChoice({ action: "accept" });
  expect(screen.getByText("This was the only option.")).toBeTruthy();
});
