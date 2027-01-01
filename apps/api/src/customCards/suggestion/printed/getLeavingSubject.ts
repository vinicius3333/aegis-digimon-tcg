import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { ReadingContext } from "#api/customCards/suggestion/printed/ReadingContext";

export function getLeavingSubject(context: ReadingContext | undefined): Target | undefined {
  return context?.isOtherLeaving ? { filter: {}, count: 1, sourceRef: "triggerSubject" } : undefined;
}
