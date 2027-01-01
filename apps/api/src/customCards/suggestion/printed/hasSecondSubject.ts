import { hideQuotedText } from "#api/customCards/suggestion/hideQuotedText";

const subject = /^(?:all of |# of )?(?:your|their|this)\b/;
const change = /\b(?:gets?|gains?|can't|isn't|aren't|don't)\b/;

export function hasSecondSubject(template: string): boolean {
  const parts = hideQuotedText(template).split(/,(?:and )?| and /);
  const first = parts.findIndex((part) => change.test(part));
  return first >= 0 && parts.slice(first + 1).some((part) => subject.test(part) && change.test(part));
}
