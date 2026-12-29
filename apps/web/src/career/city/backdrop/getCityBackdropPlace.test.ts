import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import { describe, expect, it } from "vitest";
import { getCityBackdropPlace } from "@/career/city/backdrop/getCityBackdropPlace";
import { getCareerRegionScene } from "@/career/getCareerRegionScene";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";

describe("getCityBackdropPlace", () => {
  it.each([
    ["career-desk", "shop", "shop"],
    ["career-desk", "lab", "lab"],
    ["career-desk", "decks", "decks"],
    ["career-binder", "lab", "calm"],
    ["career-binder", "ranked", "calm"],
    ["career-desk", "arena", "arena"],
    ["career-league", "ranked", "ranked"],
    ["career-desk", "standings", "standings"],
    ["career-desk", "native-forest", undefined],
    ["career-result", "shop", undefined],
    ["career-notice", "ranked", undefined],
  ] as const)("gives a %s screen on the %s picture the %s backdrop", (className, name, place) => {
    expect(getCityBackdropPlace({ image: getCityStillPath({ name }), className })).toBe(place);
  });

  it("gives the screens of a region the backdrop of that region", () => {
    expect(getCityBackdropPlace({ image: "/career-trail/regions/freezeland.webp", className: "career-fight" })).toBe(
      "freezeland",
    );
  });

  it.each(careerBackDimension)("gives stage $id its own backdrop, not the one of Mount Infinity", (region) => {
    expect(getCityBackdropPlace({ image: getCareerRegionScene({ region }), className: "career-fight" })).toBe(
      "back-dimension",
    );
  });
});
