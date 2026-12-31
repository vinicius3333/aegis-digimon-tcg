import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import type { ReadingContext } from "#api/customCards/suggestion/printed/ReadingContext";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

type Params = { lead: ClauseTemplate; actions: readonly Action[]; context?: ReadingContext };

const singleSubjectEvents: ReadonlySet<string> = new Set([
  "whenAttacking",
  "whenOpponentAttacks",
  "whenPlayed",
  "whenSuspended",
  "whenUnsuspended",
  "whenOneOfYoursDigivolves",
  "whenLinked",
]);

export function getLeadContext({ lead, actions, context }: Params): ReadingContext | undefined {
  const [watcher] = actions;
  const { subject: _subject, event: _event, ...source } = context ?? {};
  if (/^(?:when|whenever|if) (?:this digimon|it) /.test(lead.template)) {
    return { ...context, subject: selfTarget };
  }
  if (watcher?.kind === "Replacement") {
    return { ...source, event: watcher.event };
  }
  if (watcher?.kind !== "SubTrigger") {
    return context;
  }
  return singleSubjectEvents.has(watcher.event)
    ? { ...source, subject: { filter: { kind: ["Digimon"] }, count: 1, sourceRef: "triggerSubject" } }
    : source;
}
