import type { CardDefinition } from "@aegis/shared/cards/types";
import { CardKind } from "@aegis/shared/schema/enums";

export function isTamerHost({ kinds }: CardDefinition): boolean {
  return kinds.includes(CardKind.Tamer) && !kinds.includes(CardKind.Digimon);
}
