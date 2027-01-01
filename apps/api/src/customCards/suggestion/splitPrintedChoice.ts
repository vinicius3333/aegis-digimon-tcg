const links: readonly RegExp[] = [/ or (?=[a-z]+ing )/gi, / or (?=(?:\d+|any|the|this|your)[ [])/gi];
const leadingVerb = /^by [a-z]+ing /i;

export function splitPrintedChoice(wording: string): readonly [string, string] | undefined {
  const pieces = links.map((link) => wording.split(link)).find(({ length }) => length > 1);
  const [first, second] = pieces ?? [];
  const [verb] = leadingVerb.exec(wording) ?? [];
  if (!first || !second || !verb || pieces?.length !== 2) {
    return undefined;
  }
  return [first, /^[a-z]+ing /i.test(second) ? `by ${second}` : `${verb}${second}`];
}
