import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CareerMatch } from "@/career/CareerMatch";
import { CareerMatchIntro } from "@/game/career/CareerMatchIntro";
import type { PerkMatch } from "@/game/perks/PerkMatch";
import { careerEn } from "@/i18n/career.en";
import { I18nProvider } from "@/i18n/I18nProvider";

type RenderParams = { match: CareerMatch; opponentName?: string; perkMatch?: PerkMatch };

function renderIntro({ match, opponentName, perkMatch }: RenderParams) {
  const onSkip = vi.fn<() => void>();
  render(
    <I18nProvider>
      <CareerMatchIntro
        match={match}
        perkMatch={perkMatch}
        viewer={{ name: "Tai" }}
        opponent={opponentName ? { name: opponentName } : undefined}
        leaving={false}
        onSkip={onSkip}
      />
    </I18nProvider>,
  );
  return onSkip;
}

afterEach(cleanup);

describe("the Career battle introduction", () => {
  it("introduces the rival, the region and the bonus goal before the bot sits down", () => {
    const line = careerEn["career.rival.agumon.intro"];
    renderIntro({ match: { deckId: "deck", foeId: "agumon" } });
    expect(screen.getByRole("status").textContent).toBe(`1-1. Native Forest. Tai versus Agumon. ${line}`);
    expect(document.querySelector(".career-match-intro__line")?.textContent).toBe(line);
    expect(screen.getByTestId("career-match-intro").textContent).toContain("Keep 2+ security");
  });

  it("introduces a friend without a bonus goal", () => {
    renderIntro({ match: { deckId: "deck", isFriendGame: true }, opponentName: "Yamato" });
    expect(screen.getByRole("status").textContent).toBe("Friends. Friendly battle. Tai versus Yamato");
    expect(document.querySelector(".career-match-intro__goal")).toBeNull();
  });

  it("shows the perks of both players and warns that a repeated rival does not count", () => {
    const perkMatch: PerkMatch = { viewer: ["fortress", "power"], rival: ["assault"], stake: "none" };
    renderIntro({ match: { deckId: "deck", isRoguelike: true }, opponentName: "Ken", perkMatch });
    const intro = screen.getByTestId("career-match-intro");
    expect(intro.querySelectorAll(".career-match-intro__perks > *")).toHaveLength(3);
    expect(intro.textContent).toContain("This match is just for fun: your run does not change.");
  });

  it("is skipped by a click or any key, but not by a modifier", () => {
    const onSkip = renderIntro({ match: { deckId: "deck", foeId: "agumon" } });
    fireEvent.keyDown(window, { key: "Shift" });
    expect(onSkip).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "x" });
    expect(onSkip).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId("career-match-intro"));
    expect(onSkip).toHaveBeenCalledTimes(2);
  });
});
