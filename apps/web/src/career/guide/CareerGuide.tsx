import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { useId, useRef, useState } from "react";
import { CareerGuideMode } from "@/career/guide/CareerGuideMode";
import { CareerGuidePage } from "@/career/guide/CareerGuidePage";
import { careerGuidePages } from "@/career/guide/careerGuidePages";
import { CareerGuideTopic } from "@/career/guide/CareerGuideTopic";
import { CareerGuideTopics } from "@/career/guide/CareerGuideTopics";
import { HudIcon } from "@/career/shell/HudIcon";
import { useExitMotion } from "@/career/shell/useExitMotion";
import { Dialog } from "@/design/primitives";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/guide/guide.css";

const topics = Object.values(CareerGuideTopic).map(({ value }) => value);

const firstTopics: Partial<Record<CareerGuideMode, CareerGuideTopic>> = {
  [CareerGuideMode.TOUR.value]: CareerGuideTopic.CAREER.value,
  [CareerGuideMode.ARENA_INTRO.value]: CareerGuideTopic.ARENA.value,
};

type Props = {
  mode: CareerGuideMode;
  profile: CareerProfile;
  onGo: (topic: CareerGuideTopic) => void;
  onClose: () => void;
};

export function CareerGuide({ mode, profile, onGo, onClose }: Props) {
  const { t } = useTranslation();
  const titleId = useId();
  const header = useRef<HTMLElement>(null);
  const [topic, setTopic] = useState(firstTopics[mode]);
  const [lastTopic, setLastTopic] = useState<CareerGuideTopic>();
  useExitMotion({ mark: header, layer: ".aegis-dialog-layer" });
  const index = topic ? topics.indexOf(topic) : -1;
  const isTour = mode === CareerGuideMode.TOUR.value;
  const showTopics = topic && mode === CareerGuideMode.TOPICS.value ? closeTopic : undefined;

  function closeTopic() {
    setLastTopic(topic);
    setTopic(undefined);
  }

  function press(action: () => void) {
    playSound("nav");
    action();
  }

  return (
    <Dialog className="career-guide" labelledBy={titleId} onClose={showTopics ?? onClose}>
      <header ref={header} className="career-hud career-guide__bar">
        <div className="career-window career-bar__place">
          {showTopics ? (
            <button
              type="button"
              className="career-bar__back"
              aria-label={t("mobile.back")}
              onClick={() => press(showTopics)}
            >
              <HudIcon name="back" size={38} />
            </button>
          ) : null}
          <h2 id={titleId}>{t(topic ? careerGuidePages[topic].titleKey : "career.guide.title")}</h2>
          {topic && mode !== CareerGuideMode.ARENA_INTRO.value ? (
            <small>
              {index + 1}/{topics.length}
            </small>
          ) : null}
        </div>
        {isTour ? (
          <button type="button" className="career-window career-guide__skip" onClick={() => press(onClose)}>
            {t("career.guide.skip")}
          </button>
        ) : (
          <button
            type="button"
            className="career-window career-bar__key"
            aria-label={t("common.close")}
            onClick={() => press(onClose)}
          >
            <HudIcon name="close" size={24} />
          </button>
        )}
      </header>
      {topic ? (
        <CareerGuidePage
          topic={topic}
          mode={mode}
          profile={profile}
          isFirst={index === 0}
          isLast={index === topics.length - 1}
          onTurn={(step) => setTopic(topics.at((index + step) % topics.length))}
          onGo={onGo}
          onClose={onClose}
        />
      ) : (
        <CareerGuideTopics topics={topics} lastTopic={lastTopic} onSelect={setTopic} />
      )}
    </Dialog>
  );
}
