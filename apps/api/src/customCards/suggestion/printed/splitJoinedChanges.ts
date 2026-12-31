import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { hideQuotedText } from "#api/customCards/suggestion/hideQuotedText";
import { getPronoun } from "#api/customCards/suggestion/printed/getPronoun";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type Subject = ClauseTemplate & { isCopied: boolean };

const change = "(?:gets?|gains?|can't|can(?: also| only)?|may also|isn't|aren't|doesn't|(?:is|are) also)(?: |(?=<))";
const joint = new RegExp(
  `(?:(?:,| |(?<=>))and[ ,]|,)(?=${change}|(?:it|they|their|cards|your opponent's) |(?:until [^,."]+|for the turn),)`,
  "g",
);
const subject = new RegExp(
  `^(?:this (?:digimon|tamer|(?:suspended |unsuspended )?\\[)|(?:#|up to #|all) (?:of|your)|your) ?[^,."]*?(?= ?${change})`,
);

export function splitJoinedChanges(clause: ClauseTemplate): [ClauseTemplate, ClauseTemplate][] {
  const visible = hideQuotedText(clause.template);
  const shared = readSubject(clause);
  return [...visible.matchAll(joint)].flatMap(({ 0: text, index }) => {
    const first = sliceClauseTemplate({ clause, start: 0, end: index });
    const last = sliceClauseTemplate({ clause, start: index + text.length });
    if (/^(?:it|they|their|cards|your opponent's|until|for the turn,) ?/.test(last.template)) {
      return [[first, last]];
    }
    return shared ? [[first, prefix({ shared, last })]] : [];
  });
}

function readSubject(clause: ClauseTemplate): Subject | undefined {
  const [printed] = subject.exec(clause.template) ?? [];
  if (!printed) {
    return undefined;
  }
  const { template, values } = sliceClauseTemplate({ clause, start: 0, end: printed.length });
  if (template.startsWith("this ")) {
    return { template, values, isCopied: true };
  }
  return { template: getPronoun({ template, values }), values: [], isCopied: false };
}

function prefix({ shared, last }: { shared: Subject; last: ClauseTemplate }): ClauseTemplate {
  return { template: `${shared.template} ${last.template}`, values: [...shared.values, ...last.values] };
}
