import type { PlayerIdentity } from "@/design/primitives";
import type { LatencyStore } from "@/net/createLatencyStore";
import type { NotificationInbox } from "@/notifications/useNotificationInbox";

export type CareerSite = {
  player?: PlayerIdentity;
  connection?: { connected: boolean; latency: LatencyStore };
  inbox?: NotificationInbox;
  onOpenFeedback: (feedbackId?: number) => void;
};
