import { CareerButton } from "@/career/shell/CareerButton";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  title: string;
  body?: string;
  confirmLabel: string;
  isConfirmBlocked?: boolean;
  discardLabel?: string;
  busy: boolean;
  onConfirm: () => void;
  onDiscard?: () => void;
  onClose: () => void;
};

export function CareerConfirmDialog({
  title,
  body,
  confirmLabel,
  isConfirmBlocked = false,
  discardLabel,
  busy,
  onConfirm,
  onDiscard,
  onClose,
}: Props) {
  const { t } = useTranslation();
  return (
    <CareerDialog className="career-confirm" title={title} onClose={onClose}>
      {body ? <p>{body}</p> : null}
      <div onKeyDown={moveMenuFocus}>
        <CareerButton isMain onClick={onClose}>
          {t("common.cancel")}
        </CareerButton>
        <CareerButton disabled={busy || isConfirmBlocked} onClick={onConfirm}>
          {confirmLabel}
        </CareerButton>
        {onDiscard ? (
          <CareerButton disabled={busy} onClick={onDiscard}>
            {discardLabel}
          </CareerButton>
        ) : null}
      </div>
    </CareerDialog>
  );
}
