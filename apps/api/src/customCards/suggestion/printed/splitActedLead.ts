import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { costMarks } from "#api/customCards/suggestion/printed/costMarks";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type ActedLead = { actions: Action[]; rest: ClauseTemplate; condition?: Condition };

const chosenDeletion = /^by choosing # of your digimon,delete (?:it|the chosen digimon),? ?and (?=# )/;
const mostSecurity = /^by trashing the top security card of # player with the most security cards,/;
const chosenDigimon = "chosenDigimon";

export function splitActedLead(clause: ClauseTemplate): ActedLead | undefined {
  const { template, values } = clause;
  const [deletion] = chosenDeletion.exec(template) ?? [];
  const [trashing] = mostSecurity.exec(template) ?? [];
  const lead = deletion ?? trashing;
  if (!lead || values[0] !== 1) {
    return undefined;
  }
  const rest = sliceClauseTemplate({ clause, start: lead.length });
  if (trashing) {
    return {
      actions: [{ kind: "RecoverByTrashingMostSecurity", effectTextPart: costMarks.acted, recover: false }],
      rest,
      condition: { kind: "ifThisEffectActed" },
    };
  }
  return {
    actions: [
      {
        kind: "SelectBind",
        effectTextPart: costMarks.acted,
        target: { filter: { controller: "mine", kind: ["Digimon"] }, count: 1, bindAs: chosenDigimon },
        optional: true,
        abortOnDecline: true,
      },
      { kind: "Delete", target: { filter: {}, count: 1, fromSelectionRef: chosenDigimon } },
    ],
    rest,
  };
}
