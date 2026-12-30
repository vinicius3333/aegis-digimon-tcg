import type { CareerDeck, CareerState } from "@aegis/shared/career/CareerContracts";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { findCareerDeckSource } from "@/career/decks/findCareerDeckSource";
import { LeagueDesk } from "@/career/league/LeagueDesk";
import type { CareerPlace } from "@/career/shell/CareerPlace";
import type { Translate } from "@/i18n/translationTypes";

type Params = {
  route: CareerRoute;
  origin: CareerSection;
  openingScope: CareerScope | undefined;
  state: CareerState | undefined;
  t: Translate;
};

const home: CareerRoute = { section: CareerSection.CITY.value };
const league: CareerRoute = { section: CareerSection.LEAGUE.value };

function getBoosterBack(openingScope: CareerScope | undefined): CareerRoute {
  switch (openingScope) {
    case CareerScope.LEAGUE.value:
      return { ...league, id: LeagueDesk.BOOSTERS.value };
    case CareerScope.JOURNEY.value:
      return { section: CareerSection.BOOSTERS.value };
    default:
      return home;
  }
}

type DeckTitleParams = { id: string | undefined; decks: readonly CareerDeck[]; t: Translate };

function getDeckTitle({ id, decks, t }: DeckTitleParams): string {
  if (id === undefined) {
    return t("career.home.decks");
  }
  return decks.find((deck) => deck.id === id)?.name ?? t(findCareerDeckSource(id)?.titleKey ?? "career.decks.new");
}

export function getCareerPlace({ route, origin, openingScope, state, t }: Params): CareerPlace {
  const { section, id } = route;
  const cityName = t("career.city.name");
  if (!state?.profile) {
    return { title: cityName };
  }
  switch (section) {
    case CareerSection.CITY.value:
      return { title: cityName };
    case CareerSection.LAB.value:
      return { title: t("career.home.lab"), back: home };
    case CareerSection.ARENA.value:
      return { title: t("career.service.arena"), back: home };
    case CareerSection.FRIENDS.value:
      return { title: t("careerFriends.title"), back: home };
    case CareerSection.JOURNEY.value:
      return { title: t("career.tab.journey"), back: home };
    case CareerSection.FIGHT.value: {
      const region = findCareerFoe(id ?? "")?.region;
      return {
        title: region?.name ?? t("career.tab.journey"),
        back:
          origin === CareerSection.ARENA.value
            ? { section: origin }
            : { section: CareerSection.JOURNEY.value, id: region?.id },
      };
    }
    case CareerSection.RESULT.value:
      return { title: cityName, back: home };
    case CareerSection.LEAGUE_STARTER.value:
      return { title: t("career.service.starters"), back: league };
    case CareerSection.STARTER.value:
      return {
        title: t("career.service.starters"),
        back: origin === CareerSection.SHOP.value ? { section: origin } : home,
      };
    case CareerSection.SHOP.value:
      return { title: t("career.tab.shop"), back: home };
    case CareerSection.BOOSTERS.value:
      return { title: t("career.home.boosters"), back: getBoosterBack(openingScope) };
    case CareerSection.CARDS.value:
      return { title: t("career.tab.cards"), back: home };
    case CareerSection.DECKS.value:
      return {
        title: getDeckTitle({ id, decks: state.profile.collection.decks, t }),
        back: id === undefined ? home : { section },
      };
    case CareerSection.LEAGUE.value: {
      const name = t("career.tab.league");
      if (!state.league.entry || id === undefined) {
        return { title: name, back: home };
      }
      return {
        title: id === LeagueDesk.STANDINGS.value ? t("career.league.standings") : t("career.home.boosters"),
        back: league,
      };
    }
    case CareerSection.LEAGUE_DECKS.value:
      return {
        title: getDeckTitle({
          id,
          decks: [...(state.league.entry?.collection.decks ?? []), ...state.profile.collection.decks],
          t,
        }),
        back: id === undefined ? league : { section },
      };
  }
}
