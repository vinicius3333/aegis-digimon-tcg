import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { CityBackdropPlace } from "@/career/city/backdrop/CityBackdropPlace";
import { getCareerRegionScene } from "@/career/getCareerRegionScene";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";

const BINDER = "career-binder";
const DESK = "career-desk";
const LEAGUE = "career-league";
const deskPlaces: Readonly<Record<string, CityBackdropPlace>> = {
  [getCityStillPath({ name: "arena" })]: CityBackdropPlace.ARENA.value,
  [getCityStillPath({ name: "ranked" })]: CityBackdropPlace.RANKED.value,
  [getCityStillPath({ name: "standings" })]: CityBackdropPlace.STANDINGS.value,
  [getCityStillPath({ name: "shop" })]: CityBackdropPlace.SHOP.value,
  [getCityStillPath({ name: "lab" })]: CityBackdropPlace.LAB.value,
  [getCityStillPath({ name: "decks" })]: CityBackdropPlace.DECKS.value,
};
const regionPlaces: Readonly<Record<string, CityBackdropPlace>> = Object.fromEntries(
  [...careerRegions, ...careerBackDimension].map((region) => [
    getCareerRegionScene({ region }),
    region.isPostgame ? CityBackdropPlace.BACK_DIMENSION.value : (region.id as CityBackdropPlace),
  ]),
);

type Params = { image: string; className: string };

export function getCityBackdropPlace({ image, className }: Params): CityBackdropPlace | undefined {
  if (className === BINDER) {
    return CityBackdropPlace.CALM.value;
  }
  return className === DESK || className === LEAGUE ? deskPlaces[image] : regionPlaces[image];
}
