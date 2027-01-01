import type { Perk } from "@aegis/shared/roguelike/Perk";
import { HudIcon } from "@/career/shell/HudIcon";
import { usePerkWords } from "@/game/perks/usePerkWords";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { anomaly: Perk };

export function CareerFightAnomaly({ anomaly }: Props) {
  const { t } = useTranslation();
  const { name, text } = usePerkWords()(anomaly);
  return (
    <p className="career-fight__anomaly">
      <HudIcon name={`perk-${anomaly}`} size={44} />
      <span>
        <small>{t("perk.anomaly.label")}</small>
        <b>{name}</b>
        {text}
      </span>
    </p>
  );
}
