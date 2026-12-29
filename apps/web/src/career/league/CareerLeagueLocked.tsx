import { CareerProgressBar } from "@/career/CareerProgressBar";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerScene } from "@/career/shell/CareerScene";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { won: number; total: number; onNavigate: (route: CareerRoute) => void };

export function CareerLeagueLocked({ won, total, onNavigate }: Props) {
  const { t } = useTranslation();
  return (
    <CareerScene className="career-desk" image={getCityStillPath({ name: "ranked" })}>
      <section className="career-window career-locked" data-service="league">
        <h2>{t("career.tab.league")}</h2>
        <p>
          <HudIcon name="lock" />
          {t("career.league.locked", { won, total })}
        </p>
        <CareerProgressBar value={won} maximum={total} label={t("career.region.progress", { won, total })} />
        <CareerButton isMain onClick={() => onNavigate({ section: CareerSection.JOURNEY.value })}>
          {t("career.service.toJourney")}
        </CareerButton>
      </section>
    </CareerScene>
  );
}
