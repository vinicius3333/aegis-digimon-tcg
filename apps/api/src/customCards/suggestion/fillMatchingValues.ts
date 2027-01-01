import { printFormatVariation } from "#api/customCards/formats/printFormatVariation";
import type { ClauseTemplate, ClauseValue } from "#api/customCards/suggestion/ClauseTemplate";
import { readClauseTemplate } from "#api/customCards/suggestion/readClauseTemplate";
import { removeReminderTexts } from "#api/customCards/suggestion/removeReminderTexts";

type Params = { text: string; wording: string; reminders: ReadonlySet<string> };
type TemplateToken = { text: string; values: ClauseValue[] };

const nameList = String.raw`\[\*\](?:(?:,? ?(?:and|or) ?|,|\/)\[\*\])*`;
const token = new RegExp(String.raw`${nameList}|\[[^\]]*\]|#|[\p{L}\p{N}'’-]+|[^\s]`, "gu");
const slot = /\[\*\]|#/g;
const boundary = /^[.,:・]$/;

export function fillMatchingValues({ text, wording, reminders }: Params): string {
  const official = readClauseTemplate({ text: wording, reminders });
  const own = splitTokens(readClauseTemplate({ text, reminders }));
  const others = splitTokens(official);
  const ownByOther = new Map(listSharedTokens({ own, others }).map(([position, other]) => [other, position]));
  const newValues = others.flatMap(({ values }, other) => {
    const position = ownByOther.get(other);
    return position !== undefined && hasSameNeighbors({ own, others, position, other })
      ? own[position]!.values
      : values;
  });
  return newValues.every((value, position) => value === official.values[position])
    ? wording
    : printFormatVariation({
        format: { text: removeReminderTexts({ text: wording, reminders }), ...official },
        newValues,
        reminders,
      });
}

function splitTokens({ template, values }: ClauseTemplate): TemplateToken[] {
  let nextValue = 0;
  return (template.match(token) ?? []).map((text) => {
    const firstValue = nextValue;
    nextValue += text.match(slot)?.length ?? 0;
    return { text, values: values.slice(firstValue, nextValue) };
  });
}

type TokensParams = { own: readonly TemplateToken[]; others: readonly TemplateToken[] };

function listSharedTokens({ own, others }: TokensParams): [number, number][] {
  const lengths = Array.from({ length: own.length + 1 }, () => Array<number>(others.length + 1).fill(0));
  for (let row = own.length - 1; row >= 0; row -= 1) {
    for (let column = others.length - 1; column >= 0; column -= 1) {
      lengths[row]![column] =
        own[row]!.text === others[column]!.text
          ? 1 + lengths[row + 1]![column + 1]!
          : Math.max(lengths[row + 1]![column]!, lengths[row]![column + 1]!);
    }
  }
  const shared: [number, number][] = [];
  let row = 0;
  let column = 0;
  while (row < own.length && column < others.length) {
    if (own[row]!.text === others[column]!.text) {
      shared.push([row, column]);
      row += 1;
      column += 1;
    } else if (lengths[row + 1]![column]! >= lengths[row]![column + 1]!) {
      row += 1;
    } else {
      column += 1;
    }
  }
  return shared;
}

function hasSameNeighbors({
  own,
  others,
  position,
  other,
}: TokensParams & { position: number; other: number }): boolean {
  return [-1, 1].every((step) => getNeighbor(own[position + step]) === getNeighbor(others[other + step]));
}

function getNeighbor(neighbor: TemplateToken | undefined): string {
  return neighbor === undefined || boundary.test(neighbor.text) ? "" : neighbor.text;
}
