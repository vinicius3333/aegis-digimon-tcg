import type { LeaveCause } from "@aegis/shared/protocol/LeaveCause";
import { printedTimingLabel } from "@/game/overlay/effectText";
import { useTranslation } from "@/i18n";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";

type Params = { leaveCause: LeaveCause | undefined };

export function LeaveCauseNote({ leaveCause }: Params) {
  const getCardName = useTranslatedCardName();
  const { t } = useTranslation();
  if (!leaveCause) {
    return null;
  }
  const effect = [getCardName(leaveCause.sourceCardId), printedTimingLabel(leaveCause.timing)]
    .filter(Boolean)
    .join(" ");
  return (
    <p className="leave-cause-note">
      {t("overlay.leaveCause", { effect })}
      {leaveCause.alreadyPrevented ? <strong>{t("overlay.leaveCauseProtected")}</strong> : null}
    </p>
  );
}
