import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { useId, useRef, useState } from "react";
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

type Props = {
  intro?: CareerGuideTopic;
  profile: CareerProfile;
  onGo: (topic: CareerGuideTopic) => void;
  onClose: () => void;
};

export function CareerGuide({ intro, profile, onGo, onClose }: Props) {
  const { t } = useTranslation();
  const titleId = useId();
  const header = useRef<HTMLElement>(null);
  const [topic, setTopic] = useState(intro);
  const [lastTopic, setLastTopic] = useState<CareerGuideTopic>();
  useExitMotion({ mark: header, layer: ".aegis-dialog-layer" });
  const index = topic ? topics.indexOf(topic) : -1;
  const showTopics = topic && !intro ? closeTopic : undefined;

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
          {topic && !intro ? (
            <small>
              {index + 1}/{topics.length}
            </small>
          ) : null}
        </div>
        <button
          type="button"
          className="career-window career-bar__key"
          aria-label={t("common.close")}
          onClick={() => press(onClose)}
        >
          <HudIcon name="close" size={24} />
        </button>
      </header>
      {topic ? (
        <CareerGuidePage
          topic={topic}
          isIntro={intro !== undefined}
          profile={profile}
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
