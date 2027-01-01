// @vitest-environment jsdom

import { careerRegions } from "@aegis/shared/career/careerRegions";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { backDimension } from "@/career/journey/backDimension";
import { CareerJourneyList } from "@/career/journey/CareerJourneyList";
import { I18nProvider } from "@/i18n/I18nProvider";

const journeyVictories = careerRegions.flatMap(({ foes }) => foes.map(({ id }) => id));

function renderBackDimension(victories: readonly string[]) {
  const { container } = render(
    <I18nProvider>
      <CareerJourneyList
        victories={victories}
        goals={[]}
        regionId={backDimension.id}
        onSelectRegion={vi.fn<(regionId: string) => void>()}
        onSelectFoe={vi.fn<(foeId: string) => void>()}
      />
    </I18nProvider>,
  );
  return () => container.querySelector(".career-rival-stage img")?.getAttribute("src");
}

afterEach(cleanup);

describe("the Back Dimension", () => {
  it("stands the selected boss on the map", () => {
    const getStandingBoss = renderBackDimension([...journeyVictories, ...backDimension.foes.map(({ id }) => id)]);
    expect(getStandingBoss()).toBe("/career-trail/charms/omnimon.webp");
    fireEvent.click(screen.getByRole("button", { name: /Gallantmon/ }));
    expect(getStandingBoss()).toBe("/career-trail/charms/gallantmon.webp");
  });

  it("keeps a boss the player cannot fight yet hidden", () => {
    const getStandingBoss = renderBackDimension(journeyVictories);
    fireEvent.click(screen.getByRole("button", { name: /Susanoomon/ }));
    expect(getStandingBoss()).toBe("/career-trail/charms/locked.webp");
  });
});
