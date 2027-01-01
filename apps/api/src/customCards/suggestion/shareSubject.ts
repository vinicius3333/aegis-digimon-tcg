import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";

const subject = /^this (?:digimon|tamer)(?= )/;
const predicate = /^(?:isn't|can't|can|gets?|gains?)\b(?! # memory\b)/;

export function shareSubject([first, last]: readonly [ClauseTemplate, ClauseTemplate]): [
  ClauseTemplate,
  ClauseTemplate,
] {
  const [shared] = subject.exec(first.template) ?? [];
  return shared && predicate.test(last.template)
    ? [first, { ...last, template: `${shared} ${last.template}` }]
    : [first, last];
}
