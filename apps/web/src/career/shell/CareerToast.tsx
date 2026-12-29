import { useEffect } from "react";
import type { CareerNoticeMessage } from "@/career/shell/CareerNoticeMessage";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslation } from "@/i18n/useTranslation";

const SHOWN_MILLISECONDS = 3000;

type Props = { notice: CareerNoticeMessage; isProblem?: boolean; onDismiss: () => void };

export function CareerToast({ notice, isProblem = false, onDismiss }: Props) {
  const { t } = useTranslation();
  const { message, isWarning } = notice;

  useEffect(() => {
    if (isProblem) {
      return;
    }
    const timer = setTimeout(onDismiss, SHOWN_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [isProblem, notice, onDismiss]);

  return (
    <div className="career-toast" data-problem={isProblem || undefined} data-warning={isWarning || undefined}>
      <p role={isProblem ? "alert" : "status"}>
        {isProblem || isWarning ? <HudIcon name="alert" /> : null}
        {message}
      </p>
      {isProblem ? (
        <button type="button" className="career-icon-button" aria-label={t("common.close")} onClick={onDismiss}>
          <HudIcon name="close" size={20} />
        </button>
      ) : null}
    </div>
  );
}
