import { useId, useRef, type CSSProperties, type ReactNode } from "react";
import { CareerNoticeSlot } from "@/career/shell/CareerNoticeSlot";
import { HudIcon } from "@/career/shell/HudIcon";
import { useExitMotion } from "@/career/shell/useExitMotion";
import { Dialog } from "@/design/primitives";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  title: string;
  className?: string;
  style?: CSSProperties;
  onBack?: () => void;
  onClose: () => void;
  badge?: ReactNode;
  children: ReactNode;
};

export function CareerDialog({ title, className = "", style, onBack, onClose, badge, children }: Props) {
  const { t } = useTranslation();
  const titleId = useId();
  const header = useRef<HTMLElement>(null);
  useExitMotion({ mark: header, layer: ".aegis-dialog-layer" });
  return (
    <Dialog
      className={`career-window career-dialog ${className}`.trimEnd()}
      style={style}
      labelledBy={titleId}
      onClose={onBack ?? onClose}
    >
      <header ref={header} className="career-dialog__header">
        {onBack ? (
          <button
            type="button"
            className="career-icon-button"
            aria-label={t("mobile.back")}
            onClick={() => {
              playSound("nav");
              onBack();
            }}
          >
            <HudIcon name="back" />
          </button>
        ) : null}
        <h2 id={titleId}>{title}</h2>
        {badge}
        <button
          type="button"
          className="career-icon-button"
          aria-label={t("common.close")}
          onClick={() => {
            playSound("nav");
            onClose();
          }}
        >
          <HudIcon name="close" size={20} />
        </button>
      </header>
      <CareerNoticeSlot />
      {children}
    </Dialog>
  );
}
