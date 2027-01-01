import type { Filter } from "@aegis/shared/effects/ir/filters/filter";

type Params = { cards: Filter; form: Filter | undefined };

const formKeys: ReadonlySet<string> = new Set(["kind", "excludeSelf"] satisfies (keyof Filter)[]);

export function isPlayedForm({ cards, form }: Params): boolean {
  const forms = form && getAlternatives(form);
  const kinds = forms?.flatMap(({ kind }) => kind ?? []) ?? [];
  const isPlain = forms?.every((alternative) => Object.keys(alternative).every((key) => formKeys.has(key)));
  return (
    isPlain === true &&
    kinds.length > 0 &&
    getAlternatives(cards).every(({ kind }) => kind?.every((played) => kinds.includes(played)) ?? true)
  );
}

function getAlternatives({ or, ...shared }: Filter): Filter[] {
  return or?.map((alternative) => ({ ...shared, ...alternative })) ?? [shared];
}
