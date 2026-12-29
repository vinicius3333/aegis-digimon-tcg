import { expect, it } from "vitest";
import { cityLots } from "@/career/city/places/cityLots";
import type { CityPlace } from "@/career/city/places/CityPlace";
import { buildCityKitInstances } from "@/career/city/scene/buildCityKitInstances";
import { buildCityModelInstances } from "@/career/city/scene/buildCityModelInstances";
import { SplatModel } from "@/career/journey/trail/splat/SplatModel";

const residents = [{ name: "Agumon", cardId: "ST1-03" }];
const places: CityPlace[] = [
  { lot: cityLots[0]!, residents, cardId: "ST1-03" },
  { lot: cityLots[1]!, residents, cardId: "ST1-03" },
  { lot: cityLots[2]!, residents },
  { lot: cityLots[3]!, residents: [], nextName: "Gabumon" },
  { lot: cityLots[4]!, residents: [] },
];

it("marks only the next home and leaves residents without a stand", () => {
  expect(buildCityModelInstances({ places }).map(({ model }) => model)).toEqual(["site"]);
  expect(buildCityKitInstances({ places, placements: [] }).map(({ model }) => model)).toEqual([
    SplatModel.MARKER.value,
  ]);
});
