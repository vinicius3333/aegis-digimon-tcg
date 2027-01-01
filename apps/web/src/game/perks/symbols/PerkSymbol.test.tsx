import { Perk } from "@aegis/shared/roguelike/Perk";
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { PerkArt } from "@/game/perks/PerkArt";
import { perkSymbols } from "@/game/perks/symbols/perkSymbols";

afterEach(cleanup);

it.each(Object.values(Perk).map(({ value }) => value))("draws the %s symbol without an image file", (perk) => {
  const { container } = render(<PerkArt perk={perk} />);
  expect(container.querySelector(".perk-symbol")?.childElementCount).toBeGreaterThan(0);
  expect(container.querySelector("img")).toBeNull();
});

it("keeps the plain panel when a perk has no symbol yet", () => {
  const { assault, ...others } = perkSymbols;
  Object.assign(perkSymbols, { assault: undefined });
  const { container } = render(<PerkArt perk="assault" />);
  Object.assign(perkSymbols, { ...others, assault });
  expect(container.querySelector(".perk-panel")).not.toBeNull();
  expect(container.querySelector(".perk-symbol")?.childElementCount).toBe(0);
});
