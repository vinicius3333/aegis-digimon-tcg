import type { CareerFoe } from "@aegis/shared/career/CareerRegion";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { useEffect, useRef } from "react";
import { CareerBonusStar } from "@/career/CareerBonusStar";
import { getCareerStageNumber } from "@/career/getCareerStageNumber";
import { getCareerFoeStatusText } from "@/career/journey/getCareerFoeStatusText";
import { getTrailStopState } from "@/career/journey/trail/getTrailStopState";
import { TrailStopState } from "@/career/journey/trail/TrailStopState";
import { CareerCharm } from "@/career/portrait/CareerCharm";
import { HudIcon } from "@/career/shell/HudIcon";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { lockedStandee } from "@/career/standee/lockedStandee";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/journey/rivals.css";

type Props = {
  foes: readonly CareerFoe[];
  victories: readonly string[];
  goals: readonly string[];
  currentFoeId: string | undefined;
  selectedId: string;
  onSelect: (foeId: string) => void;
};

export function CareerRivalRail({ foes, victories, goals, currentFoeId, selectedId, onSelect }: Props) {
  const { t } = useTranslation();
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const selected = list.current?.querySelector<HTMLElement>("[aria-current]");
    if (list.current && selected) {
      list.current.scrollLeft = selected.offsetLeft - (list.current.clientWidth - selected.offsetWidth) / 2;
    }
  }, [selectedId]);

  return (
    <ul ref={list} className="career-rail" aria-label={t("career.trail.stops")} onKeyDown={moveMenuFocus}>
      {foes.map((foe) => {
        const state = getTrailStopState({ foeId: foe.id, victories, currentFoeId });
        const place = findCareerFoe(foe.id);
        const code = place ? getCareerStageNumber(place) : "";
        return (
          <li key={foe.id}>
            <button
              type="button"
              className="career-rail__face"
              data-pad={foe.id === selectedId ? "start follow" : "follow"}
              data-state={state}
              aria-current={foe.id === selectedId || undefined}
              aria-label={`${code} ${foe.name}. ${getCareerFoeStatusText({ foe, state, victories, goals, t })}`}
              onClick={() => {
                playSound("nav");
                onSelect(foe.id);
              }}
            >
              <span className="career-rail__charm">
                <CareerCharm name={state === TrailStopState.LOCKED.value ? lockedStandee : foe.name} />
              </span>
              {state === TrailStopState.CURRENT.value ? <small>{t("career.city.next")}</small> : null}
              {state === TrailStopState.BEATEN.value ? (
                <span className="career-rail__pips">
                  <HudIcon name="check" size={16} />
                  <CareerBonusStar isDone={goals.includes(foe.id)} size={20} />
                </span>
              ) : null}
              <b>{code}</b>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
