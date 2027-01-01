import { careerRegions } from "@aegis/shared/career/careerRegions";
import { CareerService } from "@aegis/shared/career/CareerService";
import { careerShopkeeper } from "@/career/careerShopkeeper";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { careerFriendsScene } from "@/career/friends/careerFriendsScene";
import { getCareerRegionScene } from "@/career/getCareerRegionScene";
import { getCareerRegionTilePath } from "@/career/getCareerRegionTilePath";
import { CareerGuideTopic } from "@/career/guide/CareerGuideTopic";
import { arenaScene } from "@/career/roguelike/arenaScene";
import type { CareerKeptService } from "@/career/shell/CareerKeptService";
import type { TranslationKey } from "@/i18n/translationTypes";

type CareerGuidePage = {
  titleKey: TranslationKey;
  lineKey: TranslationKey;
  goKey: TranslationKey;
  scene: string;
  tile?: string;
  guest: string;
  service?: CareerKeptService;
};

const [forest, , canyon] = careerRegions;

export const careerGuidePages: Record<CareerGuideTopic, CareerGuidePage> = {
  [CareerGuideTopic.CAREER.value]: {
    titleKey: "career.mode.name",
    lineKey: "career.guide.career",
    goKey: "career.guide.toDecks",
    scene: getCityStillPath({ name: "stage-complete" }),
    guest: "Agumon",
  },
  [CareerGuideTopic.JOURNEY.value]: {
    titleKey: "career.tab.journey",
    lineKey: "career.guide.journey",
    goKey: "career.service.toJourney",
    scene: getCareerRegionScene({ region: forest! }),
    tile: getCareerRegionTilePath({ region: forest! }),
    guest: "Greymon",
  },
  [CareerGuideTopic.RIVALS.value]: {
    titleKey: "career.trail.stops",
    lineKey: "career.guide.rivals",
    goKey: "career.fight.against",
    scene: getCareerRegionScene({ region: canyon! }),
    tile: getCareerRegionTilePath({ region: canyon! }),
    guest: "Unimon",
  },
  [CareerGuideTopic.ARENA.value]: {
    titleKey: "career.tab.roguelike",
    lineKey: "career.guide.arena",
    goKey: "career.home.arenaPlay",
    scene: arenaScene,
    guest: "Tyrannomon",
  },
  [CareerGuideTopic.BOOSTERS.value]: {
    titleKey: "career.home.boosters",
    lineKey: "career.guide.boosters",
    goKey: "career.guide.toShop",
    scene: getCityStillPath({ name: "shop" }),
    guest: careerShopkeeper.name,
  },
  [CareerGuideTopic.LAB.value]: {
    titleKey: "career.service.lab",
    lineKey: "career.guide.lab",
    goKey: "career.guide.toLab",
    scene: getCityStillPath({ name: "decks" }),
    guest: "Drimogemon",
    service: CareerService.LAB,
  },
  [CareerGuideTopic.MISSIONS.value]: {
    titleKey: "career.service.missions",
    lineKey: "career.guide.missions",
    goKey: "career.guide.toMissions",
    scene: getCityStillPath({ name: "missions" }),
    guest: "Palmon",
    service: CareerService.MISSIONS,
  },
  [CareerGuideTopic.FRIENDS.value]: {
    titleKey: "careerFriends.title",
    lineKey: "career.guide.friends",
    goKey: "career.guide.toFriends",
    scene: careerFriendsScene,
    guest: "Patamon",
  },
};
