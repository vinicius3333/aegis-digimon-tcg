import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";

type Params = { clause: ClauseTemplate; previous: ClauseTemplate | undefined };

const lasting = String.raw`until [^.",]*?(?:turn ends|turn(?! ends))|for the turn`;
const addition =
  /^(?:(?:if|by trashing) [^,.]+,)?(?:it|they|that digimon) (?:also|further) (?:gets?|gains?|can't|isn't|aren't)(?: |<)[^."]*$/;
const stated = new RegExp(`${lasting}|\\bduring\\b`);
const usual = new RegExp(`^(${lasting}),|(?:^| )(${lasting})$`);

export function inheritDuration({ clause, previous }: Params): ClauseTemplate {
  const [, early, late] = usual.exec(previous?.template ?? "") ?? [];
  const duration = early ?? late;
  return duration && addition.test(clause.template) && !stated.test(clause.template)
    ? { ...clause, template: `${clause.template} ${duration}` }
    : clause;
}
