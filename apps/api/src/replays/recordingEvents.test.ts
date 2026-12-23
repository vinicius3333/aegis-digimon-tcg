import type { SequencedServerEvent } from "@aegis/shared";
import { expect, it } from "vitest";
import { recordingEvents } from "#api/replays/recording";

it("leaves out actions the engine rejected after accepting them, which the replay viewer refuses", () => {
  const placed = { seq: 1, batch: "batch-1", stateVersion: 1 };
  const events: SequencedServerEvent[] = [
    { ...placed, kind: "actionRejected", intent: "playCard", reason: "insufficient-memory" },
    { ...placed, seq: 2, kind: "turnEnded", endingSeat: 0, nextSeat: 1, turnCount: 1 },
  ];

  expect(recordingEvents(events).map((event) => event.kind)).toEqual(["turnEnded"]);
});
