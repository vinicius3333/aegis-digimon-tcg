import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { listPaidCosts } from "#api/customCards/suggestion/printed/listPaidCosts";
import type { ReadingContext } from "#api/customCards/suggestion/printed/ReadingContext";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import { isPaidWithSelf } from "#api/customCards/suggestion/printed/isPaidWithSelf";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";
import { singleSubjectEvents } from "#api/customCards/suggestion/printed/singleSubjectEvents";

type Params = { lead: ClauseTemplate; actions: readonly Action[]; context?: ReadingContext };

const attackEvents: ReadonlySet<string> = new Set(["whenAttacking", "whenOpponentAttacks"]);
const holderEvents: ReadonlySet<string> = new Set(["onAddDigivolutionCards", "whenLinkTrashed"]);
const triggerSubject: Target = { filter: {}, count: 1, sourceRef: "triggerSubject" };
const leaveEvents: ReadonlySet<string> = new Set(["wouldBeDeleted", "wouldLeavePlay"]);

const ownStackLead =
  /^(?:if|while) ?(?:(?:there are|you have|\[).* (?:under this (?:digimon|tamer)|in this digimon's digivolution cards)|your opponent has no [^.,]* this digimon|this digimon's stack has .+)$/;
const attackerLead = /^if the attacking digimon (?:is|has) ?/;
const defenderLead = /^when(?:ever)? this digimon attacks (?:an|(?:#|any|one) of your) opponent's (?!digimon or )/;

export function getLeadContext({ lead, actions, context }: Params): ReadingContext | undefined {
  const [watcher] = actions;
  const { cardPlace } = context ?? {};
  const source: ReadingContext = { cardPlace };
  const isSelf = /^(?:when|whenever|if) this (?:digimon|tamer)(?:'s name)? /.test(lead.template);
  if (watcher?.kind === "Replacement") {
    const { event, sourceFilter } = watcher;
    return isSelf || sourceFilter?.isSelfRef
      ? { ...source, event, subject: selfTarget }
      : {
          ...source,
          event,
          hasUnclearSubject: true,
          ...(event === "wouldDigivolve" && { group: triggerSubject }),
          ...(leaveEvents.has(event) && { isOtherLeaving: true }),
        };
  }
  if (isSelf) {
    return {
      ...context,
      subject: selfTarget,
      ...(defenderLead.test(lead.template) && {
        defender: { filter: {}, count: 1, sourceRef: "triggerDefender" as const },
      }),
    };
  }
  const isAboutAttacker = watcher?.condition?.kind === "triggerAttackBy" || attackerLead.test(lead.template);
  if (context?.isAttacker && isAboutAttacker) {
    return { ...context, subject: triggerSubject, hasUnclearSubject: false };
  }
  if (watcher?.kind === "CostGatedBlock" && actions.length > 1) {
    return context;
  }
  const isPaid = watcher?.kind === "CostGatedBlock" && "cost" in watcher;
  const costs = isPaid ? listPaidCosts(watcher.cost) : [];
  const host = costs.map(({ bindHostAs, target }) => bindHostAs ?? target?.bindAs).find((name) => name !== undefined);
  if (host) {
    return { ...source, subject: { filter: {}, count: 1, fromSelectionRef: host } };
  }
  const isAboutSelf =
    (costs.length > 0 && !context?.subject && costs.every(isPaidWithSelf)) ||
    (watcher && watcher.kind !== "SubTrigger" && "condition" in watcher && ownStackLead.test(lead.template)) ||
    (watcher?.kind === "SubTrigger" && watcher.sourceFilter?.isSelfRef === true);
  if (isAboutSelf) {
    const { event, ...known } = context ?? {};
    return {
      ...known,
      ...(event && (known.hasUnclearSubject || !leaveEvents.has(event)) && { event }),
      subject: selfTarget,
      ...(watcher?.kind === "SubTrigger" &&
        watcher.event === "onDigiBurstCardDiscarded" && { cardPlace: CardPlace.TRASH.value }),
    };
  }
  if (watcher?.kind !== "SubTrigger") {
    return context;
  }
  return singleSubjectEvents.has(watcher.event)
    ? {
        ...source,
        subject: triggerSubject,
        isAttacker: attackEvents.has(watcher.event),
      }
    : {
        ...source,
        hasUnclearSubject: true,
        watched: watcher.event,
        ...(holderEvents.has(watcher.event) && { group: triggerSubject }),
      };
}
