import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { CareerAvatar } from "@/career/CareerAvatar";
import { CareerCardFace } from "@/career/CareerCardFace";
import { formatCareerElapsed } from "@/career/versus/formatCareerElapsed";
import { getCareerCharmPath } from "@/career/standee/getCareerCharmPath";
import type { PlayerIdentity } from "@/design/primitives";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/versus/careerVersus.css";

const SECOND_MS = 1000;
const shadows = ["agumon", "gabumon", "patamon", "palmon", "ogremon", "penguinmon"];

type Props = {
  player: Pick<PlayerIdentity, "name" | "avatarId" | "avatarUrl">;
  cardId?: string;
  title: string;
  note?: ReactNode;
  badge?: string;
  rivalName?: string;
};

export function CareerVersus({ player, cardId, title, note, badge, rivalName }: Props) {
  const { t } = useTranslation();
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / SECOND_MS)), SECOND_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="career-pairing">
      <div className="career-pairing__side">
        {cardId ? (
          <CareerCardFace cardId={cardId} decorative />
        ) : (
          <span className="career-pairing__slot" data-ready>
            <CareerAvatar {...player} size={104} />
          </span>
        )}
        <strong>
          {cardId ? <CareerAvatar {...player} size={28} /> : null}
          {title}
        </strong>
        {note ? <small>{note}</small> : null}
      </div>
      <div className="career-pairing__center">
        <b>{t("spectator.liveVersus")}</b>
        <time aria-hidden="true">{formatCareerElapsed(seconds)}</time>
        {badge ? <span className="career-badge">{badge}</span> : null}
      </div>
      <div className="career-pairing__side" aria-hidden="true">
        <span className="career-pairing__slot" data-card={cardId ? true : undefined}>
          {shadows.map((name, index) => (
            <img
              key={name}
              src={getCareerCharmPath(name)}
              alt=""
              draggable={false}
              style={{ "--shadow-index": index } as CSSProperties}
            />
          ))}
          <b>?</b>
        </span>
        <strong>{rivalName ?? t("game.opponent")}</strong>
      </div>
    </div>
  );
}
