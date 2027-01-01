import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { ComparedCard } from "#api/customCards/suggestion/printed/ComparedCard";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readPrintedCost } from "#api/customCards/suggestion/printed/readPrintedCost";

const revealed =
  /^by (?<cost>revealing [^.,]+),place (?:it|them|that card|those cards) (?:(?:at|on) (?:the )?(?<end>top|bottom) of your security stack|as your (?<place>top|bottom) security cards?)(?: face[ -](?<face>up|down))?$/;

export function readRevealedPlacement({ clause, subject }: PrintedPartParams): Action[] | undefined {
  const { cost: printed, end, place, face } = matchFoldedClause({ clause, pattern: revealed }) ?? {};
  const cost = printed && readPrintedCost({ clause: printed, subject });
  const target = cost?.kind === "reveal" ? cost.target : undefined;
  const filter = target && compareWithTrigger({ filter: target.filter, isTriggered: subject?.sourceRef !== undefined });
  return cost && target && filter
    ? [
        {
          kind: "SecurityManipulation",
          op: "placeAsSecurity",
          controller: "mine",
          from: ["hand"],
          source: "revealed",
          toTop: (end ?? place)?.text === "top",
          ...(face?.text === "up" && { faceUp: true }),
          cost: { ...cost, target: { ...target, filter } },
          optional: true,
          abortOnDecline: true,
        },
      ]
    : undefined;
}

type CompareParams = { filter: Filter; isTriggered: boolean };

function compareWithTrigger({ filter, isTriggered }: CompareParams): Filter | undefined {
  const { relativeTo, ...others } = filter;
  if (!relativeTo) {
    return filter;
  }
  const { attr, op, selectionRef } = relativeTo;
  const isSameLevel = attr === "level" && op === "eq" && selectionRef === ComparedCard.CHOSEN.value;
  return isSameLevel && isTriggered ? { ...others, levelEqTriggerSource: true } : undefined;
}
