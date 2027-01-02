import type { CSSProperties } from "react";
import { careerShopkeeper } from "@/career/careerShopkeeper";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { getThemedStillPath } from "@/career/getThemedStillPath";
import { HudIcon } from "@/career/shell/HudIcon";
import { useDarkMode } from "@/design/darkMode";
import { Icons } from "@/design/icons";
import { Button } from "@/design/primitives";
import { HomeCareerCardImage } from "@/home/HomeCareerCardImage";
import { useTranslation } from "@/i18n/useTranslation";

const TILE_ICON_SIZE = 30;

type Props = { isPending: boolean; onOpen: () => void; onHide: () => void };

export function HomeCareerBanner({ isPending, onOpen, onHide }: Props) {
  const { t } = useTranslation();
  const isDark = useDarkMode();
  const scene = getThemedStillPath({ path: getCityStillPath({ name: "stage-new" }), isDark });
  return (
    <section
      className="home-career"
      aria-labelledby="home-career-title"
      style={{ "--home-career-scene": `url(${scene})`, visibility: isPending ? "hidden" : undefined } as CSSProperties}
    >
      <div className="home-career__scene" aria-hidden="true">
        <div className="home-career__view" />
        <HomeCareerCardImage className="home-career__lead" cardId={careerShopkeeper.cardId} />
      </div>
      <div className="home-career__panel">
        <h2 id="home-career-title">{t("career.mode.name")}</h2>
        <p>{t("career.home.start")}</p>
        <ul className="home-career__tiles">
          <li>
            <HudIcon name="map" size={TILE_ICON_SIZE} />
            {t("career.tab.journey")}
          </li>
          <li>
            <HudIcon name="booster" size={TILE_ICON_SIZE} />
            {t("career.home.boosters")} · {t("career.home.decks")}
          </li>
          <li>
            <HudIcon name="arena" size={TILE_ICON_SIZE} />
            {t("career.tab.roguelike")}
          </li>
        </ul>
        <Button size="lg" onClick={onOpen}>
          {t("career.home.enter")}
        </Button>
      </div>
      <button
        type="button"
        className="home-career__hide"
        aria-label={t("career.home.hide")}
        title={t("career.home.hide")}
        onClick={onHide}
      >
        <Icons.X size={16} />
      </button>
    </section>
  );
}
