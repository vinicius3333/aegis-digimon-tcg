import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerService } from "@aegis/shared/career/CareerService";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { careerGuidePreference } from "@/career/guide/careerGuidePreference";
import { CareerGuideTopic } from "@/career/guide/CareerGuideTopic";

type Params = { route: CareerRoute; profile: Pick<CareerProfile, "victories" | "arenaWins" | "roguelike"> };

export function findDueCareerGuide({
  route: { section, id },
  profile: { victories, arenaWins, roguelike },
}: Params): CareerGuideTopic | undefined {
  const hasWon = victories.length > 0;
  const places: readonly { section: CareerSection; topic: CareerGuideTopic; isDue: boolean }[] = [
    { section: CareerSection.CITY.value, topic: CareerGuideTopic.CAREER.value, isDue: !hasWon },
    { section: CareerSection.JOURNEY.value, topic: CareerGuideTopic.JOURNEY.value, isDue: hasWon },
    { section: CareerSection.FIGHT.value, topic: CareerGuideTopic.RIVALS.value, isDue: hasWon },
    { section: CareerSection.ROGUELIKE.value, topic: CareerGuideTopic.ARENA.value, isDue: !id && !roguelike },
    { section: CareerSection.SHOP.value, topic: CareerGuideTopic.BOOSTERS.value, isDue: true },
    { section: CareerSection.FRIENDS.value, topic: CareerGuideTopic.FRIENDS.value, isDue: !id },
    {
      section: CareerSection.LAB.value,
      topic: CareerGuideTopic.LAB.value,
      isDue: isCareerServiceOpen({
        service: CareerService.LAB.value,
        victories: listCareerUnlocks({ victories, arenaWins }),
      }),
    },
  ];
  return places.find(
    (place) => place.section === section && place.isDue && !careerGuidePreference.hasShown(place.topic),
  )?.topic;
}
