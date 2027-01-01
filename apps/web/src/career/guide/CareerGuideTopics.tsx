import { useEffect, useRef } from "react";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { careerGuidePages } from "@/career/guide/careerGuidePages";
import type { CareerGuideTopic } from "@/career/guide/CareerGuideTopic";
import { CareerModeTile } from "@/career/home/CareerModeTile";
import { CareerScene } from "@/career/shell/CareerScene";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/home/home.css";

type Props = {
  topics: readonly CareerGuideTopic[];
  lastTopic: CareerGuideTopic | undefined;
  onSelect: (topic: CareerGuideTopic) => void;
};

export function CareerGuideTopics({ topics, lastTopic, onSelect }: Props) {
  const { t } = useTranslation();
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (lastTopic) {
      list.current?.children[topics.indexOf(lastTopic)]?.querySelector("button")?.focus();
    }
  }, [topics, lastTopic]);

  return (
    <CareerScene image={getCityStillPath({ name: "stage-complete" })}>
      <ul ref={list} className="career-guide__topics">
        {topics.map((topic) => {
          const { titleKey, scene, tile, guest } = careerGuidePages[topic];
          return (
            <li key={topic}>
              <CareerModeTile
                still={tile ?? scene}
                title={t(titleKey)}
                rivalName={guest}
                onClick={() => onSelect(topic)}
              />
            </li>
          );
        })}
      </ul>
    </CareerScene>
  );
}
