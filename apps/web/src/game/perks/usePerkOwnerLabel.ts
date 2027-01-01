import { Side } from "@/game/side";
import { useTranslation } from "@/i18n/useTranslation";

export function usePerkOwnerLabel(opponentName: string) {
  const { t } = useTranslation();
  return (side: Side | undefined) => {
    if (side === undefined) {
      return t("perk.anomaly.label");
    }
    return side === Side.Viewer ? t("perk.strip.viewer") : t("perk.strip.rival", { name: opponentName });
  };
}
