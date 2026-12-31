import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { getPronoun } from "#api/customCards/suggestion/printed/getPronoun";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

const lasting = String.raw`until [^.",]*?(?:turn ends|turn(?! ends))|for the turn`;
const quoted = new RegExp(
  `^(?:(?<early>${lasting}),? ?)?(?<granted>[^"]+)"(?<effect>[^"]+)"[.,]? ?(?<late>${lasting})?\\.?$`,
  "d",
);
const verb = / (?=(?:gets?|gains?|can't)(?: |<|$))/;
const lastJoint = /,?(?: |(?<=>))and(?: gains?)? ?$/;
const statedRule = /^this digimon (?=can't|doesn't|isn't)(?!.*[.,:])/;

export function splitGrantedChange(clause: ClauseTemplate): ClauseTemplate[] | undefined {
  const groups = quoted.exec(clause.template)?.indices?.groups;
  const slice = (name: string): ClauseTemplate | undefined => {
    const range = groups?.[name];
    return range && sliceClauseTemplate({ clause, start: range[0], end: range[1] });
  };
  const [granted, effect, early, late] = [slice("granted"), slice("effect"), slice("early"), slice("late")];
  const start = granted?.template.search(verb) ?? -1;
  if (!granted || !effect || start < 0 || (early && late)) {
    return undefined;
  }
  const duration = early ?? late;
  const target = sliceClauseTemplate({ clause: granted, start: 0, end: start });
  const change = sliceClauseTemplate({ clause: granted, start: start + 1 });
  const joint = lastJoint.exec(change.template);
  const isAlone = /^gains? ?$/.test(change.template);
  const rule = statedRule.exec(effect.template.replace(/\.$/, ""));
  if (isAlone ? !rule : !joint) {
    return undefined;
  }
  const receiver = isAlone ? target : { template: getPronoun(target), values: [] };
  const gained = rule
    ? sliceClauseTemplate({ clause: effect, start: rule[0].length })
    : { template: `gains "${effect.template}"`, values: effect.values };
  const last = joinTemplates([receiver, gained, duration]);
  return joint && !isAlone
    ? [joinTemplates([target, sliceClauseTemplate({ clause: change, start: 0, end: joint.index }), duration]), last]
    : [last];
}

function joinTemplates(parts: readonly (ClauseTemplate | undefined)[]): ClauseTemplate {
  const known = parts.filter((part) => part !== undefined);
  return {
    template: known.map(({ template }) => template.replace(/\.$/, "")).join(" "),
    values: known.flatMap(({ values }) => values),
  };
}
