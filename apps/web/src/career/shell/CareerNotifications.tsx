import { useEffect } from "react";
import { CareerCommand } from "@/career/shell/CareerCommand";
import { useTranslation } from "@/i18n/useTranslation";
import { NotificationItem } from "@/notifications/NotificationItem";
import { openNotification } from "@/notifications/openNotification";
import type { NotificationInbox } from "@/notifications/useNotificationInbox";
import "@/notifications/notificationBell.css";

type Props = { inbox: NotificationInbox; onOpenFeedback: (feedbackId?: number) => void };

export function CareerNotifications({ inbox, onOpenFeedback }: Props) {
  const { t } = useTranslation();
  const { items, unread, loading, failed, nextBefore, load } = inbox;

  useEffect(() => {
    void load();
  }, [load]);

  function getStateText(): string | undefined {
    if (failed) {
      return t("notifications.failed");
    }
    if (items.length > 0) {
      return undefined;
    }
    return loading ? t("common.loading") : t("notifications.empty");
  }

  const stateText = getStateText();
  return (
    <>
      {stateText ? (
        <p className="aegis-notifications__state" role="status">
          {stateText}
        </p>
      ) : null}
      <ul className="aegis-notifications__list">
        {items.map((notification) => (
          <li key={notification.id}>
            <NotificationItem
              notification={notification}
              onSelect={() => {
                void inbox.markRead([notification.id]);
                openNotification({ notification, onOpenFeedback });
              }}
            />
          </li>
        ))}
      </ul>
      {nextBefore === null ? null : (
        <CareerCommand disabled={loading} onClick={() => void inbox.loadMore()}>
          {t("notifications.older")}
        </CareerCommand>
      )}
      {unread > 0 ? (
        <CareerCommand onClick={() => void inbox.markAllRead()}>{t("notifications.markAllRead")}</CareerCommand>
      ) : null}
    </>
  );
}
