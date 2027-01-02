import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CareerStandee } from "@/career/standee/CareerStandee";

vi.mock("@/game/arena3d/isWebGlAvailable", () => ({ isWebGlAvailable: () => false }));

it("shows the flat charm on a device that cannot draw the 3D standee", () => {
  const { container } = render(<CareerStandee name="Palmon" />);
  expect(container.querySelector("img")?.getAttribute("src")).toBe("/career-trail/charms/palmon.webp");
});
