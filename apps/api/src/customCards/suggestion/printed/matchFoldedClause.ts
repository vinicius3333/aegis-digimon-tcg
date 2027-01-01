import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";

type Params = { clause: FoldedClause; pattern: RegExp };

export function matchFoldedClause({ clause, pattern }: Params): Record<string, FoldedClause | undefined> | undefined {
  const match = new RegExp(pattern.source, "d").exec(clause.text);
  if (!match) {
    return undefined;
  }
  return {
    all: clause,
    ...Object.fromEntries(
      Object.entries(match.indices?.groups ?? {}).map(([name, range]) => [
        name,
        range && sliceClause({ clause, range }),
      ]),
    ),
  };
}

type SliceParams = { clause: FoldedClause; range: readonly [number, number] };

function sliceClause({ clause: { text, values, filters }, range: [start, end] }: SliceParams): FoldedClause {
  return {
    text: text.slice(start, end),
    values: values.slice(count({ text, end: start, slot: /#|\[\*\]/g }), count({ text, end, slot: /#|\[\*\]/g })),
    filters: filters.slice(count({ text, end: start, slot: /\{cards\}/g }), count({ text, end, slot: /\{cards\}/g })),
  };
}

function count({ text, end, slot }: { text: string; end: number; slot: RegExp }): number {
  return text.slice(0, end).match(slot)?.length ?? 0;
}
