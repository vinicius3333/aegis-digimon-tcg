import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { onClick: () => void };

export function CareerGuideButton({ onClick }: Props) {
  const { t } = useTranslation();
  const title = t("career.guide.title");
  return (
    <button
      type="button"
      className="career-window career-mission-strip career-guide-button"
      aria-haspopup="dialog"
      aria-label={title}
      onClick={() => {
        playSound("nav");
        onClick();
      }}
    >
      <HudIcon name="info" />
      <span>{title}</span>
    </button>
  );
}
