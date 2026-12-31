import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import type { ReadingContext } from "#api/customCards/suggestion/printed/ReadingContext";
import { isPaidWithSelf } from "#api/customCards/suggestion/printed/isPaidWithSelf";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";
import { singleSubjectEvents } from "#api/customCards/suggestion/printed/singleSubjectEvents";

type Params = { lead: ClauseTemplate; actions: readonly Action[]; context?: ReadingContext };

const attackEvents: ReadonlySet<string> = new Set(["whenAttacking", "whenOpponentAttacks"]);
const leaveEvents: ReadonlySet<string> = new Set(["wouldBeDeleted", "wouldLeavePlay"]);

const ownStackLead =
  /^if (?:there are|you have|\[).* (?:under this (?:digimon|tamer)|in this digimon's digivolution cards)$/;

export function getLeadContext({ lead, actions, context }: Params): ReadingContext | undefined {
  const [watcher] = actions;
  const { cardPlace } = context ?? {};
  const source: ReadingContext = { cardPlace };
  const isSelf = /^(?:when|whenever|if) this (?:digimon|tamer) /.test(lead.template);
  if (watcher?.kind === "Replacement") {
    return { ...source, event: watcher.event, ...(isSelf ? { subject: selfTarget } : { hasUnclearSubject: true }) };
  }
  if (isSelf) {
    return { ...context, subject: selfTarget };
  }
  if (watcher?.kind === "CostGatedBlock" && actions.length > 1) {
    return context;
  }
  const isPaid = watcher?.kind === "CostGatedBlock" && "cost" in watcher;
  const costs = isPaid ? (watcher.cost.costs ?? [watcher.cost]) : [];
  const host = costs.map(({ bindHostAs, target }) => bindHostAs ?? target?.bindAs).find((name) => name !== undefined);
  if (host) {
    return { ...source, subject: { filter: {}, count: 1, fromSelectionRef: host } };
  }
  const isAboutSelf =
    (costs.length > 0 && !context?.subject && costs.every(isPaidWithSelf)) ||
    (watcher?.kind === "ConditionalBranch" && ownStackLead.test(lead.template)) ||
    (watcher?.kind === "SubTrigger" && watcher.sourceFilter?.isSelfRef === true);
  if (isAboutSelf) {
    const { event, ...known } = context ?? {};
    return { ...known, ...(event && !leaveEvents.has(event) && { event }), subject: selfTarget };
  }
  if (watcher?.kind !== "SubTrigger") {
    return context;
  }
  return singleSubjectEvents.has(watcher.event)
    ? {
        ...source,
        subject: { filter: {}, count: 1, sourceRef: "triggerSubject" },
        isAttacker: attackEvents.has(watcher.event),
      }
    : { ...source, hasUnclearSubject: true };
}
