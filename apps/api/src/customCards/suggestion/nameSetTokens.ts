import { isFields } from "#api/customCards/suggestion/isFields";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";

type Params = { piece: ScriptPiece; tokenNames?: readonly string[] };

export function nameSetTokens({ piece, tokenNames = [] }: Params): ScriptPiece {
  if (tokenNames.length === 0) {
    return piece;
  }
  const findName = (token: unknown) => {
    const printed = String(isFields(token) ? token.name : token).replace(/ token$/i, "");
    return tokenNames.find((name) => name.toLowerCase() === printed.toLowerCase());
  };
  return JSON.parse(JSON.stringify(piece), (_, value: unknown) => {
    if (!isFields(value) || value.kind !== "PlayToken" || !Array.isArray(value.tokens)) {
      return value;
    }
    const customTokens = value.tokens.map(findName);
    const { tokens: _tokens, controller: _controller, ...action } = value;
    return customTokens.includes(undefined) ? value : { ...action, kind: "PlayCustomToken", customTokens };
  }) as ScriptPiece;
}
