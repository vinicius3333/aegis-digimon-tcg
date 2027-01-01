import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type LookedBranch = { condition: Condition; rest: ClauseTemplate };
export type SecurityLook = { before: Action[]; branches: LookedBranch[]; after: Action[] };

const chosenSecurity = "chosenSecurity";
const chosen =
  /^(?:search|look at) your security stack,(?:and |then )?reveal # card (?:among|from|in) it,? ?and add it to (?:your|the) hand(?:\.|(?=if ))/;
const shuffled = /(?:\.|(?<=>))(?:then(?:, ?| ))?shuffle your security stack\.?$/;
const revealed = /^reveal the top card of your opponent's security stack(?:\.|(?=if ))/;
const returned =
  /(?:\.|(?<=>))(?:then(?:, ?| ))?(?:place|return) (?:the revealed|that) card (?:on|at|to)(?: the)? (?<end>top or bottom|top) of (?:your opponent's|their|the) security stack(?: face down)?\.?$/;
const look = /(?:^|\.|(?<=>))if (?:that card is|it's|it is|the revealed card is) (?<look>[^,.]{1,120}),/g;
const negation = /\bnon-(?!digi-egg)/;
const laterSentence = /[.>](?:then\b|(?=.))/;

export function splitSecurityLook(clause: ClauseTemplate): SecurityLook | undefined {
  const { template } = clause;
  const search = chosen.exec(template);
  const shuffle = search && shuffled.exec(template);
  if (search && shuffle && clause.values[0] === 1) {
    const branches = readBranches({
      clause: sliceClauseTemplate({ clause, start: search[0].length, end: shuffle.index }),
      getCondition: (filter) => ({ kind: "bindingContains", ref: chosenSecurity, filter }),
    });
    return (
      branches && {
        before: [
          {
            kind: "SecurityManipulation",
            op: "toHand",
            controller: "mine",
            amount: 1,
            chooseFromSecurity: true,
            bindResultAs: chosenSecurity,
          },
        ],
        branches,
        after: [{ kind: "SecurityManipulation", op: "shuffle", controller: "mine" }],
      }
    );
  }
  const reveal = revealed.exec(template);
  const place = reveal && returned.exec(template);
  const branches =
    reveal &&
    readBranches({
      clause: sliceClauseTemplate({ clause, start: reveal[0].length, end: place?.index }),
      getCondition: (filter) => ({ kind: "triggerRevealedMatchesFilter", filter }),
    });
  const op = place?.groups?.end === "top or bottom" ? "addTopOrBottom" : "addTop";
  return branches
    ? {
        before: [{ kind: "SecurityManipulation", op: "revealTop", controller: "opponent" }],
        branches,
        after: [{ kind: "SecurityManipulation", op, controller: "opponent", source: "revealed", faceDown: true }],
      }
    : undefined;
}

type BranchParams = { clause: ClauseTemplate; getCondition: (filter: Filter) => Condition };

function readBranches({ clause, getCondition }: BranchParams): LookedBranch[] | undefined {
  const leads = [...clause.template.matchAll(look)];
  const branches = leads.map(({ 0: lead, index, groups }, position) => {
    const start = index + lead.length;
    const printed = groups?.look ?? "";
    const filter = readLook(sliceClauseTemplate({ clause, start: start - 1 - printed.length, end: start - 1 }));
    const condition = filter && getCondition(filter);
    return (
      condition && {
        condition: negation.test(printed) ? { kind: "not" as const, condition } : condition,
        rest: sliceClauseTemplate({ clause, start, end: leads[position + 1]?.index }),
      }
    );
  });
  const known = branches.filter((branch) => branch !== undefined);
  const isClear = known.every(({ rest }) => !laterSentence.test(rest.template.replace(/\.$/, "")));
  return leads[0]?.index === 0 && known.length === leads.length && isClear ? known : undefined;
}

function readLook({ template, values }: ClauseTemplate): Filter | undefined {
  const named = template.replace(negation, "");
  const printed = foldClause({ template: /^[a-z]+$/.test(named) ? `${named} card` : named, values });
  const { cards } = matchFoldedClause({ clause: printed, pattern: /^(?:an? )?(?<cards>\{cards\})$/ }) ?? {};
  return cards?.filters[0];
}
