import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { careerRivalIds } from "@aegis/shared/career/careerRivalIds";
import { findCareerStarter } from "@aegis/shared/career/findCareerStarter";
import { getCareerDailyMissions } from "@aegis/shared/career/getCareerDailyMissions";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { useEffect, useRef } from "react";
import { careerShopkeeper } from "@/career/careerShopkeeper";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { PadRole } from "@/career/gamepad/PadRole";
import { CareerGuideMode } from "@/career/guide/CareerGuideMode";
import { careerGuidePages } from "@/career/guide/careerGuidePages";
import { CareerGuideStage } from "@/career/guide/CareerGuideStage";
import { CareerGuideTopic } from "@/career/guide/CareerGuideTopic";
import { getCareerLockText } from "@/career/home/getCareerLockText";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerScene } from "@/career/shell/CareerScene";
import { HudIcon } from "@/career/shell/HudIcon";
import { CareerTalk } from "@/career/talk/CareerTalk";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type StepParams = { step: -1 | 1; disabled?: boolean };

type Props = {
  topic: CareerGuideTopic;
  mode: CareerGuideMode;
  profile: CareerProfile;
  isFirst: boolean;
  isLast: boolean;
  onTurn: (step: number) => void;
  onGo: (topic: CareerGuideTopic) => void;
  onClose: () => void;
};

export function CareerGuidePage({ topic, mode, profile, isFirst, isLast, onTurn, onGo, onClose }: Props) {
  const { t } = useTranslation();
  const page = useRef<HTMLDivElement>(null);
  const cameFromTopics = useRef(mode === CareerGuideMode.TOPICS.value);
  const { titleKey, lineKey, goKey, scene, service } = careerGuidePages[topic];
  const { victories, starters } = profile;
  const isTour = mode === CareerGuideMode.TOUR.value;
  const next = findNextCareerFoe({ victories });
  const line = t(lineKey, {
    rivals: careerRivalIds.length,
    boosters: careerEconomy.bossChoicePacks,
    wins: roguelikeRules.winsToFinish,
    lives: roguelikeRules.hearts,
    perks: roguelikeRules.offerSize,
    missions: getCareerDailyMissions({ now: Date.now() }).length,
  });
  const goText =
    topic === CareerGuideTopic.RIVALS.value && !next
      ? t("career.service.toJourney")
      : t(goKey, { name: next?.foe.name ?? "" });

  useEffect(() => {
    if (cameFromTopics.current || document.activeElement?.matches(":disabled")) {
      cameFromTopics.current = false;
      page.current?.querySelector<HTMLElement>("[data-main]")?.focus();
    }
  }, [topic]);

  function renderStep({ step, disabled }: StepParams) {
    const role = step === 1 ? PadRole.NEXT.value : PadRole.PREVIOUS.value;
    return (
      <button
        type="button"
        className="career-icon-button"
        data-pad={role}
        aria-label={t(step === 1 ? "career.guide.next" : "career.guide.previous")}
        disabled={disabled}
        onClick={() => {
          playSound("nav");
          onTurn(step);
        }}
      >
        <HudIcon name={role} />
      </button>
    );
  }

  const isLocked = service && !isCareerServiceOpen({ service: service.value, victories });
  return (
    <div ref={page} data-mode={mode} className="career-guide__page">
      <CareerScene image={scene}>
        <div key={topic} className="career-guide__stage" data-topic={topic} inert>
          <CareerGuideStage topic={topic} profile={profile} />
        </div>
        <div className="career-guide__words">
          {isLocked ? (
            <p className="career-window career-guide__note">
              <HudIcon name="lock" size={24} />
              {getCareerLockText({ service, title: t(titleKey), t })}
            </p>
          ) : null}
          <CareerTalk name={findCareerStarter(starters[0])?.digimon ?? careerShopkeeper.name} line={line}>
            {mode === CareerGuideMode.ARENA_INTRO.value ? null : renderStep({ step: -1, disabled: isTour && isFirst })}
            <CareerButton isMain={!isTour} onClick={() => onGo(topic)}>
              {goText}
            </CareerButton>
            {isTour ? (
              <CareerButton isMain padRole={PadRole.NEXT.value} onClick={isLast ? onClose : () => onTurn(1)}>
                {t(isLast ? "career.guide.start" : "career.guide.next")}
              </CareerButton>
            ) : null}
            {mode === CareerGuideMode.TOPICS.value ? renderStep({ step: 1 }) : null}
          </CareerTalk>
        </div>
      </CareerScene>
    </div>
  );
}
