import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";

type Params = Record<"usual" | "replaced", ClauseTemplate>;

const source = / ?(?:from|in) (?:your|the) (?:hand or trash|trash or hand|hand|trash)\b/g;
const stated = new RegExp(`^(?:you may )?play #[^.]*?(${source.source}) without paying `);
const unstated = /^(?:you may )?play #(?![^.]*\b(?:from|in (?:your|the)|under)\b)[^.]*?(?= ?without paying )/;
const power = / gets? [+-]# dp$/;
const timedPower = / gets? [+-]# dp (for the turn|until [^.,]+ turn ends)$/;

export function inheritUsualTerms({ usual, replaced }: Params): ClauseTemplate {
  const [, inherited] = stated.exec(usual.template) ?? [];
  const isOnlySource = usual.template.match(source)?.length === 1;
  if (inherited && isOnlySource) {
    return { ...replaced, template: replaced.template.replace(unstated, `$& ${inherited.trim()}`) };
  }
  const [, duration] = timedPower.exec(usual.template) ?? [];
  return duration && power.test(replaced.template)
    ? { ...replaced, template: `${replaced.template} ${duration}` }
    : replaced;
}
