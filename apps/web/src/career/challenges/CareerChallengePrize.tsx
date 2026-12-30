import { getCareerPacksText } from "@/career/result/getCareerPacksText";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { bits: number; packs: number };

export function CareerChallengePrize({ bits, packs }: Props) {
  const { t, locale } = useTranslation();
  const bitsText = bits.toLocaleString(locale);
  return (
    <span className="career-challenge-prize">
      <span className="career-missions__prize">
        <HudIcon name="bits" size={20} />
        <span aria-hidden="true">+{bitsText}</span>
        <span className="aegis-sr-only">{t("career.mission.paid", { bits: bitsText })}</span>
      </span>
      {packs > 0 ? (
        <span className="career-missions__prize">
          <HudIcon name="booster" size={20} />
          <span aria-hidden="true">+{packs}</span>
          <span className="aegis-sr-only">{getCareerPacksText({ count: packs, t })}</span>
        </span>
      ) : null}
    </span>
  );
}
