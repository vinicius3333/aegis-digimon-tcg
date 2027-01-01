import type { Perk } from "@aegis/shared/roguelike/Perk";
import { HudIcon } from "@/career/shell/HudIcon";
import { usePerkWords } from "@/game/perks/usePerkWords";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { perk: Perk; ownerName?: string };

export function CareerFightPerk({ perk, ownerName }: Props) {
  const { t } = useTranslation();
  const { name, text, short } = usePerkWords()(perk);
  return (
    <p className="career-fight__perk" data-owned={ownerName !== undefined || undefined}>
      <HudIcon name={`perk-${perk}`} size={44} />
      <span>
        <small>{ownerName ? t("perk.strip.rival", { name: ownerName }) : t("perk.anomaly.label")}</small>
        <b>{name}</b>
        <span>{ownerName ? short : text}</span>
      </span>
    </p>
  );
}
