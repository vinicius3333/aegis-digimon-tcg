import { CareerStarterBox } from "@/career/start/CareerStarterBox";
import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { countArenaWinsToRegion } from "@aegis/shared/career/countArenaWinsToRegion";
import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { getCareerProductName } from "@/career/getCareerProductName";
import { HudIcon } from "@/career/shell/HudIcon";
import { findNextCareerUnlock } from "@/career/shop/findNextCareerUnlock";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

const SHOWN_PRODUCTS = 3;

type Props = {
  showStarters?: boolean;
  profile: Pick<CareerProfile, "victories" | "arenaWins">;
  onNavigate: (route: CareerRoute) => void;
};

export function CareerNextUnlock({ profile, onNavigate, showStarters }: Props) {
  const { t } = useTranslation();
  const unlock = findNextCareerUnlock({ profile, showStarters });
  if (!unlock) {
    return null;
  }
  const { region, goalRegion, productIds, starters, foeId } = unlock;
  function getGoal() {
    if (showStarters) {
      return t("career.shop.moreDecks");
    }
    return region.isPostgame || goalRegion.isPostgame
      ? t("career.shop.moreBoosters")
      : t("career.shop.nextUnlock", { region: goalRegion.name });
  }
  const hiddenCount = (starters ?? productIds).length - SHOWN_PRODUCTS;
  return (
    <button
      type="button"
      className="career-shelf__next"
      onClick={() => {
        playSound("nav");
        onNavigate(
          foeId
            ? { section: CareerSection.FIGHT.value, id: foeId }
            : { section: CareerSection.JOURNEY.value, id: region.id },
        );
      }}
    >
      <HudIcon name="lock" />
      <span className="career-shelf__goal">
        <span>
          {getGoal()}{" "}
          <small>{t("career.unlock.orArena", { wins: countArenaWinsToRegion({ ...profile, region }) })}</small>
        </span>{" "}
        <span className="career-shelf__sets">
          {starters
            ? starters.slice(0, SHOWN_PRODUCTS).map((starter) => (
                <span key={starter.value}>
                  <CareerStarterBox product={starter} />
                  ST-{starter.productId.slice(2)}{" "}
                </span>
              ))
            : productIds.slice(0, SHOWN_PRODUCTS).map((productId) => (
                <span key={productId}>
                  <img src={findBoosterProduct(productId)?.coverUrl} alt="" width={26} height={44} draggable={false} />
                  {getCareerProductName(productId)}{" "}
                </span>
              ))}
          {hiddenCount > 0 ? <span>+{hiddenCount}</span> : null}
        </span>
      </span>
      <HudIcon name="next" size={20} />
    </button>
  );
}
