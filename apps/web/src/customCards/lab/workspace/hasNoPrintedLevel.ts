import type { CustomCardFacts } from "@aegis/shared/customCards/CustomCardFacts";
import { customCardFieldsByKind } from "@aegis/shared/customCards/customCardFieldsByKind";

export function hasNoPrintedLevel({ kind, level }: Pick<CustomCardFacts, "kind" | "level">): boolean {
  return customCardFieldsByKind[kind].includes("level") && level === undefined;
}
