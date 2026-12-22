import { buildSentryException } from "@aegis/shared/diagnostics/buildSentryException";
import { buildSentryTags } from "@aegis/shared/diagnostics/buildSentryTags";

const WINDOW_MS = 60_000;
const MAX_ERRORS_PER_WINDOW = 30;
const CARD_ID = /\b[A-Z]{1,3}\d{0,2}-\d{2,3}\b/g;

type SeatRejection = {
  reason: string;
  clientRevision?: string;
  betaBattleRoom: boolean;
  roomId?: string;
};

type ExpiredReconnect = {
  closeCode?: number;
  offlineMs: number;
  graceSeconds: number;
  matchStarted: boolean;
  vsBot: boolean;
  roomId?: string;
  matchId?: string;
};

type CaptureFailureParams = {
  args: unknown[];
  matchId?: string;
  roomId?: string;
};

export function createApiSentry(dsn?: string) {
  async function createClient() {
    if (!dsn) {
      return;
    }
    const { NodeClient, defaultStackParser, makeNodeTransport } = await import("@sentry/node");
    const client = new NodeClient({
      dsn,
      release: process.env.AEGIS_REVISION,
      environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || "development",
      stackParser: defaultStackParser,
      transport: makeNodeTransport,
      integrations: [],
      includeServerName: false,
      sendClientReports: false,
    });
    client.init();
    return { client, parseStack: defaultStackParser };
  }

  const ready = createClient().catch(() => undefined);

  const recentErrors = new Map<string, number>();

  async function captureFailure({ args, matchId, roomId }: CaptureFailureParams) {
    const sdk = await ready;
    if (!sdk) {
      return;
    }
    const error = args.find((value) => value instanceof Error);
    const prefix = typeof args[0] === "string" ? args[0].match(/^\[([a-zA-Z0-9_/-]{1,40})\]/)?.[1] : undefined;
    const event = buildSentryException({
      stack: error?.stack,
      message: error ? `${error.name}: ${error.message}` : undefined,
      parseStack: sdk.parseStack,
      category: prefix ?? "API error",
      matchId,
      roomId,
    });
    if (shouldSend(JSON.stringify(event.exception))) {
      sdk.client.captureEvent(event);
    }
  }

  function shouldSend(signature: string) {
    const now = Date.now();
    for (const [key, at] of recentErrors) {
      if (now - at >= WINDOW_MS) {
        recentErrors.delete(key);
      }
    }
    if (recentErrors.size >= MAX_ERRORS_PER_WINDOW || recentErrors.has(signature)) {
      return false;
    }
    recentErrors.set(signature, now);
    return true;
  }

  return {
    reportIncident() {
      void ready
        .then((sdk) =>
          sdk?.client.captureEvent({
            message: "Collective disconnection protection activated",
            level: "warning",
            tags: { category: "connection_drop_burst" },
          }),
        )
        .catch(() => undefined);
    },
    reportSeatRejection({ reason, clientRevision, betaBattleRoom, roomId }: SeatRejection) {
      const revision = clientRevision?.match(/^[\w.-]{1,64}$/)?.[0] ?? "unknown";
      const cappedReason = reason.slice(0, 200);
      if (!dsn || !shouldSend(`seat:${revision}:${cappedReason}`)) {
        return;
      }
      void ready
        .then((sdk) =>
          sdk?.client.captureEvent({
            message: "Player seat rejected",
            level: "warning",
            tags: {
              ...buildSentryTags({ category: "seat_rejected", roomId }),
              client_revision: revision,
              beta_battle_room: String(betaBattleRoom),
              reason: cappedReason.replace(CARD_ID, "<card>").replace(/\s+/g, " "),
            },
            extra: { reason: cappedReason },
          }),
        )
        .catch(() => undefined);
    },
    reportExpiredReconnect({
      closeCode,
      offlineMs,
      graceSeconds,
      matchStarted,
      vsBot,
      roomId,
      matchId,
    }: ExpiredReconnect) {
      if (!dsn || !shouldSend(`reconnect-expired:${roomId}:${closeCode}`)) {
        return;
      }
      void ready
        .then((sdk) =>
          sdk?.client.captureEvent({
            message: "Player seat released after the reconnect window",
            level: "warning",
            tags: {
              ...buildSentryTags({ category: "reconnect_expired", matchId, roomId }),
              close_code: String(closeCode ?? "none"),
              grace_seconds: String(graceSeconds),
              match_started: String(matchStarted),
              vs_bot: String(vsBot),
            },
            extra: { offlineMs, graceSeconds },
          }),
        )
        .catch(() => undefined);
    },
    capture(params: CaptureFailureParams) {
      if (dsn) {
        void captureFailure(params).catch(() => undefined);
      }
    },
    async flush() {
      const sdk = await ready;
      await sdk?.client.flush(2000);
    },
  };
}
