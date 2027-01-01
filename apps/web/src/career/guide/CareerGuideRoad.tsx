import { careerRivalIds } from "@aegis/shared/career/careerRivalIds";
import type { CSSProperties } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { findCareerGuideStarters } from "@/career/guide/findCareerGuideStarters";
import { CareerCharm } from "@/career/portrait/CareerCharm";
import { HudAmount } from "@/career/shell/HudAmount";
import { useTranslation } from "@/i18n/useTranslation";

const rivals = ["Kunemon", "Kokatorimon", "MetalGreymon", "Devimon", "Etemon"];

type Props = { starter: string | undefined; victories: readonly string[] };

export function CareerGuideRoad({ starter, victories }: Props) {
  const { t } = useTranslation();
  const [{ coverCardId, aceCardId }] = findCareerGuideStarters(starter);
  const progress = `${victories.length}/${careerRivalIds.length}`;
  return (
    <div className="career-guide__road">
      <div className="career-guide__rivals">
        {rivals.map((name, index) => (
          <span key={name} style={{ "--order": index } as CSSProperties}>
            <CareerCharm name={name} />
          </span>
        ))}
      </div>
      <p className="career-window career-guide__price">
        <HudAmount icon="trophy" size={34} value={progress} label={`${t("career.trail.stops")}: ${progress}`} />
      </p>
      <div className="career-guide__cards">
        <CareerCardFace cardId={coverCardId} decorative />
        <CareerCardFace cardId={aceCardId} decorative />
      </div>
    </div>
  );
}
