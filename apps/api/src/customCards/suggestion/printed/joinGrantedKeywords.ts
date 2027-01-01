import type { Action } from "@aegis/shared/effects/ir/actions/action";

export function joinGrantedKeywords(actions: readonly Action[]): Action | undefined {
  const grants = actions.flatMap((action) => (action.kind === "GainKeyword" ? [action] : []));
  const [first, ...others] = grants;
  const keywords = grants.flatMap(({ keyword, keywords: listed }) => listed ?? (keyword ? [keyword] : []));
  const isShared = others.every(
    ({ target, duration }) => JSON.stringify([target, duration]) === JSON.stringify([first?.target, first?.duration]),
  );
  const isPlain = grants.every(({ condition, cost }) => !condition && !cost);
  if (!first || grants.length < actions.length || !isShared || !isPlain) {
    return undefined;
  }
  return others.length === 0 ? first : { ...first, keywords };
}
