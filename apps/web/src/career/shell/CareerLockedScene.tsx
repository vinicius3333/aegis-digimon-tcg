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

type Props = {
  image: string;
  service: typeof CareerService.ARENA | typeof CareerService.LAB;
  onNavigate: (route: CareerRoute) => void;
};

export function CareerLockedScene({ image, service, onNavigate }: Props) {
  const { t, locale } = useTranslation();
  const keeper = findCareerFoe(service.foeId);
  if (!keeper) {
    return null;
  }
  const { foe, region } = keeper;
  return (
    <CareerScene className="career-desk" image={image}>
      <section className="career-window career-locked" data-service={service.value}>
        <h2>{service === CareerService.LAB ? t("career.service.labAbout") : t("career.service.arenaAbout")}</h2>
        <p>
          <HudIcon name="lock" />
          {t("career.service.require", { name: foe.name, stage: getCareerStageNumber(keeper), region: region.name })}
        </p>
        <CareerNewsTiles news={listCareerNews({ foe, region, locale, t })} />
        <CareerButton isMain onClick={() => onNavigate({ section: CareerSection.JOURNEY.value, id: region.id })}>
          {t("career.service.toJourney")}
        </CareerButton>
      </section>
    </CareerScene>
  );
}
