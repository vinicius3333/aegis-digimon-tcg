import { formatCustomScript } from "@aegis/shared/customCards/script/formatCustomScript";
import { validateCustomScript } from "@aegis/shared/customCards/script/validateCustomScript";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";

export function formatPieceScript(piece: ScriptPiece | undefined): string | undefined {
  if (piece === undefined || piece.effects.length === 0) {
    return undefined;
  }
  const validation = validateCustomScript(piece);
  return validation.isValid ? formatCustomScript(validation.script) : undefined;
}
