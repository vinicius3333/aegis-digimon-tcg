import type { CareerDeck, CareerState } from "@aegis/shared/career/CareerContracts";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { dailyFightId } from "@/career/daily/dailyFightId";
import { findCareerDeckSource } from "@/career/decks/findCareerDeckSource";
import type { CareerPlace } from "@/career/shell/CareerPlace";
import type { Translate } from "@/i18n/translationTypes";

type Params = {
  route: CareerRoute;
  origin: CareerSection;
  isOpeningPacks: boolean;
  state: CareerState | undefined;
  t: Translate;
};

const home: CareerRoute = { section: CareerSection.CITY.value };

type DeckTitleParams = { id: string | undefined; decks: readonly CareerDeck[]; t: Translate };

function getDeckTitle({ id, decks, t }: DeckTitleParams): string {
  if (id === undefined) {
    return t("career.home.decks");
  }
  return decks.find((deck) => deck.id === id)?.name ?? t(findCareerDeckSource(id)?.titleKey ?? "career.decks.new");
}

export function getCareerPlace({ route, origin, isOpeningPacks, state, t }: Params): CareerPlace {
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
    case CareerSection.ROGUELIKE.value:
      return { title: t("career.tab.roguelike"), back: home };
    case CareerSection.ROGUELIKE_DECKS.value:
      return {
        title: getDeckTitle({ id, decks: state.profile.collection.decks, t }),
        back: { section: CareerSection.ROGUELIKE.value },
      };
    case CareerSection.FRIENDS.value:
      return { title: t("careerFriends.title"), back: home };
    case CareerSection.JOURNEY.value:
      return { title: t("career.tab.journey"), back: home };
    case CareerSection.FIGHT.value: {
      if (id === dailyFightId) {
        return { title: t("career.daily.title"), back: home };
      }
      const region = findCareerFoe(id ?? "")?.region;
      return {
        title: region?.name ?? t("career.tab.journey"),
        back: { section: CareerSection.JOURNEY.value, id: region?.id },
      };
    }
    case CareerSection.RESULT.value:
      return { title: cityName, back: home };
    case CareerSection.STARTER.value:
      return {
        title: t("career.service.starters"),
        back: origin === CareerSection.SHOP.value ? { section: origin } : home,
      };
    case CareerSection.SHOP.value:
      return { title: t("career.tab.shop"), back: home };
    case CareerSection.BOOSTERS.value:
      return { title: t("career.home.boosters"), back: isOpeningPacks ? { section } : home };
    case CareerSection.CARDS.value:
      return { title: t("career.tab.cards"), back: home };
    case CareerSection.DECKS.value:
      return {
        title: getDeckTitle({ id, decks: state.profile.collection.decks, t }),
        back: id === undefined ? home : { section },
      };
  }
}
