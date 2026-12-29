import { useEffect, useState } from "react";
import { CareerAvatar } from "@/career/CareerAvatar";
import { CareerCardFace } from "@/career/CareerCardFace";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { getCareerAceCardId } from "@/career/decks/getCareerAceCardId";
import { formatCareerElapsed } from "@/career/league/formatCareerElapsed";
import type { CareerLeagueGame } from "@/career/league/CareerLeagueGame";
import { getCareerFormatLabel } from "@/career/getCareerFormatLabel";
import { CareerButton } from "@/career/shell/CareerButton";
import { getCareerSceneStyle } from "@/career/shell/getCareerSceneStyle";
import { useHudScaleProperty } from "@/career/shell/useHudScaleProperty";
import { useDarkMode } from "@/design/darkMode";
import type { PlayerIdentity } from "@/design/primitives";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/shell/hud.css";
import "@/career/shell/shell.css";
import "@/career/league/leagueSearch.css";

const secondMs = 1000;
const image = getCityStillPath({ name: "ranked" });

type Props = { game: CareerLeagueGame; player: PlayerIdentity; onPlay: (game: CareerLeagueGame) => void };

export function CareerLeagueSearch({ game, player, onPlay }: Props) {
  const { t } = useTranslation();
  const isDark = useDarkMode();
  useHudScaleProperty();
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / secondMs)), secondMs);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="career-search">
      <div className="career-scene career-search__scene" data-tall style={getCareerSceneStyle({ image, isDark })} />
      <div className="career-search__sides">
        <div className="career-search__side">
          <CareerCardFace cardId={getCareerAceCardId({ cardIds: game.deck.mainDeck }) ?? ""} decorative />
          <strong>
            <CareerAvatar {...player} size={28} />
            {game.deck.name}
          </strong>
        </div>
        <div className="career-search__versus">
          <b>{t("spectator.liveVersus")}</b>
          <time aria-hidden="true">{formatCareerElapsed(seconds)}</time>
          <span className="career-badge">{getCareerFormatLabel({ format: game.band, t })}</span>
        </div>
        <div className="career-search__side" aria-hidden="true">
          <span className="career-search__empty">
            <img src="/sleeves/official-2020-blue-back.webp" alt="" draggable={false} />
            <span>
              <i />
              <i />
              <i />
            </span>
          </span>
          <strong>?</strong>
        </div>
      </div>
      <CareerButton onClick={() => onPlay({ ...game, isPractice: true })}>{t("career.league.practice")}</CareerButton>
    </div>
  );
}
