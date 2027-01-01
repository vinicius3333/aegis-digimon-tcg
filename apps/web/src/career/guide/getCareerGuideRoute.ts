import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { CareerGuideTopic } from "@/career/guide/CareerGuideTopic";

type Params = { topic: CareerGuideTopic; victories: readonly string[] };

const sections: Partial<Record<CareerGuideTopic, CareerSection>> = {
  [CareerGuideTopic.CAREER.value]: CareerSection.DECKS.value,
  [CareerGuideTopic.JOURNEY.value]: CareerSection.JOURNEY.value,
  [CareerGuideTopic.RIVALS.value]: CareerSection.JOURNEY.value,
  [CareerGuideTopic.ARENA.value]: CareerSection.ROGUELIKE.value,
  [CareerGuideTopic.BOOSTERS.value]: CareerSection.SHOP.value,
  [CareerGuideTopic.LAB.value]: CareerSection.LAB.value,
  [CareerGuideTopic.FRIENDS.value]: CareerSection.FRIENDS.value,
};

export function getCareerGuideRoute({ topic, victories }: Params): CareerRoute | undefined {
  const next = topic === CareerGuideTopic.RIVALS.value ? findNextCareerFoe({ victories }) : undefined;
  if (next) {
    return { section: CareerSection.FIGHT.value, id: next.foe.id };
  }
  const section = sections[topic];
  return section && { section };
}
