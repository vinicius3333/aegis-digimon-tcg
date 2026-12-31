import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { AuraAction } from "@aegis/shared/effects/ir/actions/statics";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readGrantedChanges } from "#api/customCards/suggestion/printed/readGrantedChanges";
import { readPrintedCondition } from "#api/customCards/suggestion/printed/readPrintedCondition";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const lasting = /^while (?<condition>.+?),(?<rest>(?:this |it |all |your ).+)$/;

export function readWhileActions(clause: FoldedClause): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: lasting });
  const condition = printed?.condition && readPrintedCondition(printed.condition);
  const isAboutSelf = printed?.condition?.text.includes("this digimon");
  const granted =
    condition &&
    printed?.rest &&
    readGrantedChanges({ clause: printed.rest, isContinuous: true, ...(isAboutSelf && { subject: selfTarget }) });
  const auras = granted?.map((action) => {
    const effect = getAuraEffect(action);
    return effect && "target" in action && action.target
      ? ({ kind: "Aura", target: action.target, effect, while: condition } as AuraAction)
      : undefined;
  });
  return auras?.every((aura) => aura !== undefined) ? auras : undefined;
}

function getAuraEffect(action: Action): AuraAction["effect"] | undefined {
  if (action.scaling) {
    return undefined;
  }
  if (action.kind === "ModifyDP" && typeof action.amount === "number") {
    return { kind: "modifyDP", amount: action.amount };
  }
  if (action.kind === "GainKeyword") {
    return { kind: "keyword", keyword: action.keyword };
  }
  return action.kind === "Restrict" && !action.byOpponentEffectsOnly
    ? ({ kind: "restriction", restriction: action.restriction } as AuraAction["effect"])
    : undefined;
}
