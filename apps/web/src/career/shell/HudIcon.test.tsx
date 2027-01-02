import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { HudIcon } from "@/career/shell/HudIcon";

it.each(["card", "decks"] as const)("draws %s as a fan of three official sleeves", (name) => {
  const { container } = render(<HudIcon name={name} />);
  const sources = [...container.querySelectorAll("img")].map((image) => image.getAttribute("src"));
  expect(sources).toEqual(Array(3).fill("/sleeves/digimon-standard.webp"));
});
