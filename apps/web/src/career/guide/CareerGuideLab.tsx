import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { getCareerCraftCost } from "@aegis/shared/career/getCareerCraftCost";
import { CareerCardFace } from "@/career/CareerCardFace";
import { findCareerGuideStarters } from "@/career/guide/findCareerGuideStarters";
import { HudAmount } from "@/career/shell/HudAmount";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslation } from "@/i18n/useTranslation";

const spares = Array.from({ length: 1 / careerEconomy.dismantleShare }, (_, index) => index);

type Props = { starter: string | undefined };

export function CareerGuideLab({ starter }: Props) {
  const { t, locale } = useTranslation();
  const [own, other] = findCareerGuideStarters(starter);
  const price = getCareerCraftCost({ cardId: other.aceCardId }) ?? 0;
  const amount = price.toLocaleString(locale);
  const label = t("career.data", { count: amount });
  return (
    <div className="career-guide__swap">
      <div>
        <span className="career-guide__spares">
          {spares.map((spare) => (
            <CareerCardFace key={spare} cardId={own.aceCardId} decorative />
          ))}
        </span>
        <p className="career-window career-guide__price">
          <HudAmount icon="data" size={28} value={`+${amount}`} label={label} />
        </p>
      </div>
      <HudIcon name="lab" size={72} />
      <div data-new>
        <CareerCardFace cardId={other.aceCardId} decorative />
        <p className="career-window career-guide__price">
          <HudAmount icon="data" size={28} value={`−${amount}`} label={label} />
        </p>
      </div>
    </div>
  );
}
