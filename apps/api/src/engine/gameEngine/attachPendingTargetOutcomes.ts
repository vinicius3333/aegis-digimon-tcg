import type { ServerEvent } from "@aegis/shared/protocol/events";
import type { PendingTargetOutcome } from "#api/engine/gameEngine/PendingTargetOutcome";

export function attachPendingTargetOutcomes(pending: PendingTargetOutcome[], event: ServerEvent): ServerEvent {
  if (event.kind === "turnEnded") {
    pending.length = 0;
    return event;
  }
  if (event.kind !== "effectResolved") {
    return event;
  }
  const isFromEvent = ({ sourceCardId }: PendingTargetOutcome) =>
    sourceCardId === undefined || sourceCardId === event.sourceCardId;
  const targetOutcomes = pending.filter(isFromEvent).map(({ outcome }) => outcome);
  if (targetOutcomes.length === 0) {
    return event;
  }
  const remaining = pending.filter((entry) => !isFromEvent(entry));
  pending.length = 0;
  pending.push(...remaining);
  return { ...event, targetOutcomes };
}
