import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { findCareerStarter } from "@aegis/shared/career/findCareerStarter";
import { getCareerDailyMissions } from "@aegis/shared/career/getCareerDailyMissions";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { useEffect, useRef } from "react";
import { careerShopkeeper } from "@/career/careerShopkeeper";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { PadRole } from "@/career/gamepad/PadRole";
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

type Props = {
  topic: CareerGuideTopic;
  isIntro: boolean;
  profile: CareerProfile;
  onTurn: (step: number) => void;
  onGo: (topic: CareerGuideTopic) => void;
  onClose: () => void;
};

export function CareerGuidePage({ topic, isIntro, profile, onTurn, onGo, onClose }: Props) {
  const { t } = useTranslation();
  const page = useRef<HTMLDivElement>(null);
  const cameFromTopics = useRef(!isIntro);
  const { titleKey, lineKey, goKey, scene, service } = careerGuidePages[topic];
  const { victories, starters } = profile;
  const next = findNextCareerFoe({ victories });
  const line = t(lineKey, {
    boosters: careerEconomy.bossChoicePacks,
    wins: roguelikeRules.winsToFinish,
    lives: roguelikeRules.hearts,
    unlockWins: roguelikeRules.winsPerRegion,
    perks: roguelikeRules.offerSize,
    missions: getCareerDailyMissions({ now: Date.now() }).length,
  });
  const goText =
    topic === CareerGuideTopic.RIVALS.value && !next
      ? t("career.service.toJourney")
      : t(goKey, { name: next?.foe.name ?? "" });

  useEffect(() => {
    if (cameFromTopics.current) {
      cameFromTopics.current = false;
      page.current?.querySelector<HTMLElement>("[data-main]")?.focus();
    }
  }, [topic]);

  function renderStep(step: -1 | 1) {
    const role = step === 1 ? PadRole.NEXT.value : PadRole.PREVIOUS.value;
    return (
      <button
        type="button"
        className="career-icon-button"
        data-pad={role}
        aria-label={t(step === 1 ? "career.guide.next" : "career.guide.previous")}
        onClick={() => {
          playSound("nav");
          onTurn(step);
        }}
      >
        <HudIcon name={role} />
      </button>
    );
  }

  const isLocked = service && !isCareerServiceOpen({ service: service.value, victories: listCareerUnlocks(profile) });
  return (
    <div ref={page} data-intro={isIntro || undefined} className="career-guide__page">
      <CareerScene image={scene}>
        <div key={topic} className="career-guide__stage" data-topic={topic} inert>
          <CareerGuideStage topic={topic} profile={profile} />
        </div>
        <div className="career-guide__words">
          {isLocked ? (
            <p className="career-window career-guide__note">
              <HudIcon name="lock" size={24} />
              {getCareerLockText({ service, title: t(titleKey), profile, t })}
            </p>
          ) : null}
          <CareerTalk name={findCareerStarter(starters[0])?.digimon ?? careerShopkeeper.name} line={line}>
            {isIntro ? (
              <CareerButton isMain onClick={onClose}>
                {t(topic === CareerGuideTopic.CAREER.value ? "career.guide.start" : "career.guide.understood")}
              </CareerButton>
            ) : (
              <>
                {renderStep(-1)}
                <CareerButton isMain onClick={() => onGo(topic)}>
                  {goText}
                </CareerButton>
                {renderStep(1)}
              </>
            )}
          </CareerTalk>
        </div>
      </CareerScene>
    </div>
  );
}
