import type { CareerSummary } from "@aegis/shared/career/CareerContracts";
import { findCareerStarter } from "@aegis/shared/career/findCareerStarter";
import { type CSSProperties, useState } from "react";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { getNearestCityStage } from "@/career/city/stills/getNearestCityStage";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { getCareerProgress } from "@/career/getCareerProgress";
import { getThemedStillPath } from "@/career/getThemedStillPath";
import { useDarkMode } from "@/design/darkMode";
import { Icons } from "@/design/icons";
import { Button } from "@/design/primitives";
import { HomeCareerCardImage } from "@/home/HomeCareerCardImage";
import { homeCareerCardPreference, type HomeCareerCardChoices } from "@/home/homeCareerCardPreference";
import { HomeCareerCustomize } from "@/home/HomeCareerCustomize";
import { HomeCareerItems } from "@/home/HomeCareerItems";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { summary: CareerSummary; onOpen: () => void; onOpenBoosters: () => void; onHide: () => void };

export function HomeCareerCard({ summary, onOpen, onOpenBoosters, onHide }: Props) {
  const { t } = useTranslation();
  const isDark = useDarkMode();
  const [choices, setChoices] = useState(homeCareerCardPreference.read);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const { victories, starter } = summary;
  const { won, total, areaName } = getCareerProgress({ victories });
  const next = findNextCareerFoe({ victories });
  const partnerCardId = findCareerStarter(starter)?.coverCardId;
  const cardId = choices.cardId ?? partnerCardId;
  const city = getCityStillPath({ name: getNearestCityStage({ victoryCount: victories.length }) });
  const scene = getThemedStillPath({ path: city, isDark });

  function change(nextChoices: HomeCareerCardChoices) {
    homeCareerCardPreference.save(nextChoices);
    setChoices(nextChoices);
  }

  return (
    <section className="home-card home-career-card" aria-labelledby="home-career-title">
      <div
        className="home-career-card__scene"
        aria-hidden="true"
        style={{ "--home-career-scene": `url(${scene})` } as CSSProperties}
      >
        {cardId ? <HomeCareerCardImage key={cardId} className="home-career-card__art" cardId={cardId} /> : null}
      </div>
      <div className="home-career-card__copy">
        <h2 id="home-career-title">{t("career.mode.name")}</h2>
        <p>{next ? t("career.home.next", { name: next.foe.name, region: next.region.name }) : t("career.home.done")}</p>
        <div className="home-career-card__play">
          <p>
            {areaName ? `${areaName}: ` : null}
            {t("career.region.progress", { won, total })}
            <progress value={won} max={total} aria-hidden="true" />
          </p>
          <Button size="sm" onClick={onOpen}>
            {t("career.result.continue")}
          </Button>
        </div>
      </div>
      <HomeCareerItems summary={summary} items={choices.items} onOpenBoosters={onOpenBoosters} />
      <button
        type="button"
        className="home-career-card__menu"
        aria-haspopup="dialog"
        aria-label={t("career.home.customize")}
        title={t("career.home.customize")}
        onClick={() => setIsCustomizing(true)}
      >
        <Icons.MoreVertical size={18} />
      </button>
      {isCustomizing ? (
        <HomeCareerCustomize
          choices={choices}
          partnerCardId={partnerCardId}
          onChange={change}
          onHide={onHide}
          onClose={() => setIsCustomizing(false)}
        />
      ) : null}
    </section>
  );
}
