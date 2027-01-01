import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";

type Params = { piece: ScriptPiece; pieces: readonly ScriptPiece[] };

const ownReactivation = /"kind":"ReactivateEffect","fromTrigger":"(\w+)","count":1/g;

export function hasUnclearReactivation({ piece, pieces }: Params): boolean {
  const printed = pieces.flatMap(({ effects }) => effects.map(({ trigger }) => trigger));
  return [...JSON.stringify(piece).matchAll(ownReactivation)].some(
    ([, reactivated]) => printed.filter((trigger) => trigger === reactivated).length > 1,
  );
}
