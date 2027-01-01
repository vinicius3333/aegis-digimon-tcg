import type { ServerEvent } from "@aegis/shared/protocol/events";

export type PerkCue = {
  key: string;
  event: Extract<ServerEvent, { kind: "perkTaken" | "perkTriggered" }>;
};
