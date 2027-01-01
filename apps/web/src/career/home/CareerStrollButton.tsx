import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { onClick: () => void };

export function CareerStrollButton({ onClick }: Props) {
  const { t } = useTranslation();
  const title = t("career.stroll.title");
  return (
    <button
      type="button"
      className="career-window career-mission-strip career-stroll-button"
      aria-label={title}
      onClick={() => {
        playSound("nav");
        onClick();
      }}
    >
      <HudIcon name="map" />
      <span>{title}</span>
    </button>
  );
}
