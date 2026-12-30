import type { AccountNotification } from "@aegis/shared/feedback/types";
import { afterEach, expect, it, vi } from "vitest";
import { openNotification } from "@/notifications/openNotification";

afterEach(() => {
  vi.unstubAllGlobals();
});

it.each(["career_trade_offered", "career_trade_accepted"] as const)("opens the Career trades from %s", (kind) => {
  const assign = vi.fn<(path: string) => void>();
  vi.stubGlobal("window", { location: { assign } });
  const notification: AccountNotification = {
    id: 1,
    kind,
    payload: { accountId: "sora", displayName: "Sora" },
    createdAt: 0,
    readAt: null,
  };
  openNotification({ notification, onOpenFeedback: () => {} });
  expect(assign).toHaveBeenCalledExactlyOnceWith("/career/friends");
});
