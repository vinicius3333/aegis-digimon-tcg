import { Icons } from "@/design/icons";
import { useTranslation } from "@/i18n/useTranslation";
import type { UseRoomResult } from "@/net/useRoom";

type Props = {
  connection: Pick<UseRoomResult, "offline" | "unstable" | "reconnectAttempt" | "actionDelayed" | "actionUnconfirmed">;
};

export function MatchConnectionNotice({ connection }: Props) {
  const { t } = useTranslation();
  const { offline, unstable, reconnectAttempt, actionDelayed, actionUnconfirmed } = connection;
  const restored = Boolean(reconnectAttempt && !offline && !unstable && !actionDelayed);

  function getWarning() {
    if (offline) {
      return t("connectionSignal.offline");
    }
    if (actionDelayed) {
      return t("connectionSignal.pendingAction");
    }
    if (unstable) {
      return t("connectionSignal.poorHint");
    }
    if (actionUnconfirmed) {
      return t("connectionSignal.unconfirmedAction");
    }
    return undefined;
  }

  const warning = getWarning();
  if (!restored && !warning) {
    return null;
  }

  return (
    <div
      className="game-connection-notice"
      role="status"
      aria-atomic="true"
      data-offline={offline || undefined}
      data-restored={(restored && !warning) || undefined}
    >
      {restored ? (
        <strong>
          <Icons.CircleCheck size={18} />
          {t("connectionSignal.restored")}
        </strong>
      ) : null}
      {warning ? <span>{warning}</span> : null}
    </div>
  );
}
