import { isFields } from "#api/customCards/suggestion/isFields";

type Fields = Readonly<Record<string, unknown>>;

export function isWatchedSecuritySeat({ event, fireCondition, sourceFilter }: Fields): boolean {
  const seat = isFields(sourceFilter) ? (sourceFilter.controller ?? "mine") : "mine";
  return (
    event === "whenSecurityRemoved" &&
    isFields(fireCondition) &&
    fireCondition.kind === "triggerRemovedSecuritySeat" &&
    fireCondition.seat === seat
  );
}
