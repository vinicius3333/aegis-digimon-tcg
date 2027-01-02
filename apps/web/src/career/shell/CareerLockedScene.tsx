import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { countArenaWinsToRegion } from "@aegis/shared/career/countArenaWinsToRegion";
import { CareerService } from "@aegis/shared/career/CareerService";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { getCareerStageNumber } from "@/career/getCareerStageNumber";
import { CareerNewsTiles } from "@/career/result/CareerNewsTiles";
import { listCareerNews } from "@/career/result/listCareerNews";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerScene } from "@/career/shell/CareerScene";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslation } from "@/i18n/useTranslation";

const service = CareerService.LAB;

type Props = {
  image: string;
  profile: Pick<CareerProfile, "victories" | "arenaWins">;
  onNavigate: (route: CareerRoute) => void;
};

export function CareerLockedScene({ image, profile, onNavigate }: Props) {
  const { t, locale } = useTranslation();
  const keeper = findCareerFoe(service.foeId);
  if (!keeper) {
    return null;
  }
  const { foe, region } = keeper;
  return (
    <CareerScene className="career-desk" image={image}>
      <section className="career-window career-locked" data-service={service.value}>
        <h2>{t("career.service.labAbout")}</h2>
        <p>
          <HudIcon name="lock" />
          {t("career.service.require", {
            name: foe.name,
            stage: getCareerStageNumber(keeper),
            region: region.name,
          })}{" "}
          {t("career.unlock.orArena", { wins: countArenaWinsToRegion({ ...profile, region }) })}
        </p>
        <CareerNewsTiles
          news={[
            ...listCareerNews({ foe, region, profile, locale, t }),
            { icon: "decks", label: t("career.deck.of", { name: foe.name }) },
          ]}
        />
        <CareerButton isMain onClick={() => onNavigate({ section: CareerSection.JOURNEY.value, id: region.id })}>
          {t("career.service.toJourney")}
        </CareerButton>
        <CareerButton onClick={() => onNavigate({ section: CareerSection.ROGUELIKE.value })}>
          {t("career.tab.roguelike")}
        </CareerButton>
      </section>
    </CareerScene>
  );
}
