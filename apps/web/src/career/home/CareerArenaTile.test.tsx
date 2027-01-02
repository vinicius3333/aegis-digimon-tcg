import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { CareerArenaTile } from "@/career/home/CareerArenaTile";
import { I18nProvider } from "@/i18n/I18nProvider";

const run = { status: "playing", wins: 3, hearts: 2 } as const;

type RenderParams = { saved: ComponentProps<typeof CareerArenaTile>["run"]; isHero: boolean };

function renderTile({ saved, isHero }: RenderParams) {
  const onClick = vi.fn<() => void>();
  render(
    <I18nProvider>
      <CareerArenaTile run={saved} isHero={isHero} onClick={onClick} />
    </I18nProvider>,
  );
  return { onClick, tile: screen.getByRole("button") };
}

afterEach(cleanup);

it.each([
  ["a player without a run", null, false, "Arena"],
  ["a run in progress", run, false, "ArenaWins 3/5 · Lives 2"],
  ["a prize that waits", { ...run, status: "finished" as const }, false, "ArenaClaim your prize1"],
  ["a player without a run, as the main tile", null, true, "ArenaEnter the Arena"],
  ["a run in progress, as the main tile", run, true, "ArenaWins 3/5 · Lives 2Continue"],
  ["a prize that waits, as the main tile", { ...run, status: "finished" as const }, true, "ArenaClaim your prize1"],
])("tells the state of the Arena to %s", (_, saved, isHero, text) => {
  const { tile, onClick } = renderTile({ saved, isHero });
  expect(tile.textContent).toBe(text);
  fireEvent.click(tile);
  expect(onClick).toHaveBeenCalledOnce();
});
