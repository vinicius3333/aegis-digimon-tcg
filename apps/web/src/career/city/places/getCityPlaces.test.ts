import { careerRegions } from "@aegis/shared/career/careerRegions";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { describe, expect, it } from "vitest";
import { careerShopkeeper } from "@/career/careerShopkeeper";
import { CityLotId } from "@/career/city/places/CityLotId";
import type { CityPlace } from "@/career/city/places/CityPlace";
import { getCityPlaces } from "@/career/city/places/getCityPlaces";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { careerFoeCards } from "@/career/journey/trail/careerFoeCards";

const main = careerRegions.filter((region) => !region.optional).flatMap((region) => region.foes);
const everyone = careerRegions.flatMap((region) => region.foes);

function getPlaces(victories: string[]): Record<string, CityPlace> {
  const places = getCityPlaces({ victories, next: findNextCareerFoe({ victories }) });
  return Object.fromEntries(places.map((place) => [place.lot.id, place]));
}

function getNames(place: CityPlace | undefined): string[] | undefined {
  return place?.residents.map(({ name }) => name);
}

describe("getCityPlaces", () => {
  it("starts with the shop and one site for the first rival, and gives nothing else away", () => {
    const { shop, "native-forest": first, ...others } = getPlaces([]);
    expect(shop).toMatchObject({ name: "Jijimon" });
    expect(first).toMatchObject({
      nextName: "Agumon",
      residents: [],
      route: { section: "journey", id: "native-forest" },
    });
    expect(Object.values(others).every(({ residents, nextName }) => residents.length === 0 && !nextName)).toBe(true);
  });

  it("gives service keepers their own building and leaves them out of the house of their region", () => {
    const places = getPlaces(["agumon", "palmon", "kunemon", "greymon"]);
    expect(places[CityLotId.MISSIONS.value]).toMatchObject({ name: "Palmon" });
    expect(places[CityLotId.ARENA.value]).toMatchObject({
      name: "Greymon",
      route: { section: "roguelike" },
    });
    expect(places[CityLotId.LAB.value]).toMatchObject({ nextName: "Drimogemon", residents: [] });
    expect(places[CityLotId.NATIVE_FOREST.value]).toMatchObject({ name: "Kunemon", isComplete: true });
    expect(getNames(places[CityLotId.NATIVE_FOREST.value])).toEqual(["Agumon", "Kunemon"]);
  });

  it("marks the house that already stands when the next rival moves in there", () => {
    const places = getPlaces(["agumon", "palmon", "kunemon", "greymon", "drimogemon", "meramon"]);
    expect(places[CityLotId.DRILL_TUNNEL.value]).toMatchObject({
      name: "Meramon",
      nextName: "Tyrannomon",
      isComplete: false,
    });
    expect(places[CityLotId.DRILL_TUNNEL.value]?.route).toBeUndefined();
  });

  it("shows the boss on the house once the boss is beaten", () => {
    const names = everyone.slice(0, 8).map((foe) => foe.id);
    expect(getPlaces(names)[CityLotId.DRILL_TUNNEL.value]).toMatchObject({
      name: "Meteormon",
      cardId: careerFoeCards.meteormon,
    });
  });

  it("never takes a home away, whatever number of rivals is beaten", () => {
    everyone.forEach((_, index) => {
      const beaten = everyone.slice(0, index + 1);
      const places = Object.values(getPlaces(beaten.map((foe) => foe.id)));
      const housed = places.flatMap((place) => getNames(place) ?? []).sort();
      expect(housed).toEqual([careerShopkeeper.name, ...beaten.map((foe) => foe.name)].sort());
    });
  });

  it("fills all thirteen places with a card when the city is complete", () => {
    const places = Object.values(getPlaces(everyone.map((foe) => foe.id)));
    expect(places).toHaveLength(13);
    expect(places.every(({ cardId, nextName }) => cardId && !nextName)).toBe(true);
  });

  it("keeps the ground of a skipped Gear Savanna empty until it is the next stop", () => {
    const { [CityLotId.GEAR_SAVANNA.value]: early } = getPlaces(main.slice(0, -1).map((foe) => foe.id));
    expect(early).toMatchObject({ residents: [], nextName: undefined });
    const places = getPlaces(main.map((foe) => foe.id));
    expect(places[CityLotId.GEAR_SAVANNA.value]).toMatchObject({ residents: [], nextName: "Patamon" });
    expect(places[CityLotId.MOUNT_INFINITY.value]).toMatchObject({ name: "Machinedramon", isComplete: true });
  });

  it("shows the shopkeeper on an official card that carries the same name", () => {
    expect(getCardDefinition(careerShopkeeper.cardId)?.nameEn).toBe(careerShopkeeper.name);
  });
});
