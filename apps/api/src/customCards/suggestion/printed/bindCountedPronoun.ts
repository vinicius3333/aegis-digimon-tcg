import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { bindCountedSubject } from "#api/customCards/suggestion/printed/bindCountedSubject";
import { countedPronoun } from "#api/customCards/suggestion/printed/countedPronoun";
import type { ReadingContext } from "#api/customCards/suggestion/printed/ReadingContext";

type Params = { actions: readonly Action[]; template: string; context?: ReadingContext };

export function bindCountedPronoun({ actions, template, context }: Params): Action[] | undefined {
  const { count = "" } = /\bfor (?:each|every)\b(?<count>[^,.]+)/.exec(template)?.groups ?? {};
  if (!countedPronoun.test(count)) {
    return [...actions];
  }
  const bound = actions.flatMap((action) => {
    const scaling = action.scaling && bindCountedSubject({ actions: [action], scaling: action.scaling, context });
    return scaling || !action.scaling ? [{ ...action, ...(scaling && { scaling }) } as Action] : [];
  });
  return bound.length === actions.length ? bound : undefined;
}
