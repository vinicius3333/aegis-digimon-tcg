import type { CSSProperties } from "react";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { getThemedStillPath } from "@/career/getThemedStillPath";
import { useDarkMode } from "@/design/darkMode";
import { Icons } from "@/design/icons";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { onOpen: () => void };

export function LobbyCareerCard({ onOpen }: Props) {
  const { t } = useTranslation();
  const isDark = useDarkMode();
  const scene = getThemedStillPath({ path: getCityStillPath({ name: "stage-middle" }), isDark });
  return (
    <button type="button" className="lobby-mode lobby-mode--career" onClick={onOpen}>
      <span
        className="lobby-mode__icon"
        style={{ "--lobby-career-scene": `url(${scene})` } as CSSProperties}
        aria-hidden="true"
      />
      <span className="lobby-mode__text">
        <span className="lobby-mode__title">{t("career.mode.name")}</span>
        <span className="lobby-mode__description lobby-mode__description--long">{t("career.home.start")}</span>
        <span className="lobby-mode__description lobby-mode__description--short">{t("career.play.short")}</span>
      </span>
      <span className="lobby-mode__meta">
        <Icons.Clock size={12} />
        {t("career.play.meta")}
      </span>
      <Icons.ArrowRight className="lobby-mode__go" size={20} aria-hidden="true" />
    </button>
  );
}
