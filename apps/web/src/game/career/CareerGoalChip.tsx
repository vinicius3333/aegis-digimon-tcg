import { useCallback, useEffect, useRef, useState } from "react";
import { CareerBonusStar } from "@/career/CareerBonusStar";
import { getCareerGoalText } from "@/career/getCareerGoalText";
import { HudIcon } from "@/career/shell/HudIcon";
import type { CareerGoalReadout } from "@/game/career/CareerGoalReadout";
import { CareerGoalState } from "@/game/career/CareerGoalState";
import { getCareerGoalProgress } from "@/game/career/getCareerGoalProgress";
import { getCareerGoalState } from "@/game/career/getCareerGoalState";
import { useDismissOnOutsidePress } from "@/game/chat/useDismissOnOutsidePress";
import { useTranslation } from "@/i18n/useTranslation";
import "@/game/career/careerGoal.css";

const NOTICE_MS = 5000;
const RIVAL_GREETING_MS = 5000;

type Props = CareerGoalReadout & { turnCount: number; securityCount: number };

export function CareerGoalChip({ goal, mainDeck, turnCount, securityCount, isMet }: Props) {
  const { t } = useTranslation();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const isOver = isMet !== undefined;
  const live = getCareerGoalState({ goal, mainDeck, turnCount, securityCount });
  const settled = isMet ? CareerGoalState.ON_TRACK.value : CareerGoalState.LOST.value;
  const state = isOver ? settled : live;
  const isLost = state === CareerGoalState.LOST.value;
  const [isOpen, setOpen] = useState(false);
  const [hasNoticed, setNoticed] = useState(isLost && turnCount > 1);
  const [isGreetingOver, setGreetingOver] = useState(!isLost);
  const isNoticeDue = isLost && !isOver && !hasNoticed && isGreetingOver;
  const close = useCallback(() => {
    setOpen(false);
    setNoticed((noticed) => noticed || isNoticeDue);
  }, [isNoticeDue]);
  useDismissOnOutsidePress(root, null, close);

  useEffect(() => {
    if (isGreetingOver) {
      return;
    }
    const timer = window.setTimeout(() => setGreetingOver(true), RIVAL_GREETING_MS);
    return () => window.clearTimeout(timer);
  }, [isGreetingOver]);

  useEffect(() => {
    if (!isNoticeDue) {
      return;
    }
    const timer = window.setTimeout(() => setNoticed(true), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [isNoticeDue]);

  const goalText = getCareerGoalText({ goal, t });
  const progress = getCareerGoalProgress({ goal, turnCount, securityCount, isLost, t });
  const { labelKey } = Object.values(CareerGoalState).find(({ value }) => value === state) ?? CareerGoalState.ON_TRACK;
  const stateText = t(isMet ? "careerBattle.goal.met" : labelKey);
  const isCardShown = isOpen || isNoticeDue;

  return (
    <div
      ref={root}
      className="career-goal"
      data-state={state}
      data-met={isMet || undefined}
      onKeyDown={(event) => {
        if (event.key === "Escape" && isCardShown) {
          event.stopPropagation();
          close();
          button.current?.focus();
        }
      }}
    >
      <button
        ref={button}
        type="button"
        className="career-goal__chip"
        aria-expanded={isCardShown}
        aria-label={`${t("careerBattle.goal.title")}: ${goalText}. ${progress.text} ${stateText}`}
        onClick={() => (isCardShown ? close() : setOpen(true))}
      >
        <span key={state} className="career-goal__icon">
          {state === CareerGoalState.AT_RISK.value ? (
            <HudIcon name="alert" size={26} />
          ) : (
            <CareerBonusStar isDone={!isLost} size={26} />
          )}
        </span>
        <span className="career-goal__text">
          <strong>{goalText}</strong>
          <small>{progress.text}</small>
        </span>
        {progress.short ? <b className="career-goal__short">{progress.short}</b> : null}
      </button>
      {isCardShown ? (
        <div className="career-goal__card">
          <p className="career-goal__title">{t("careerBattle.goal.title")}</p>
          <p>{goalText}</p>
          <p>{progress.text}</p>
          <p className="career-goal__state">{stateText}</p>
          {isLost && !isOver ? <p>{progress.lostHint}</p> : null}
        </div>
      ) : null}
      <span className="aegis-sr-only" role="status">
        {isNoticeDue ? `${t("careerBattle.goal.title")}: ${stateText}. ${progress.lostHint}` : ""}
      </span>
    </div>
  );
}
