import type { CardColor } from "@aegis/shared/schema/enums";
import type { Permanent } from "@aegis/shared/schema/Permanent";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { permanentTransformation } from "@/game/transformation";

type FindBlockingColorChangeParams = {
  cardId: string;
  base: Permanent;
};

export function findBlockingColorChange({
  cardId,
  base,
}: FindBlockingColorChangeParams): readonly CardColor[] | undefined {
  const currentColors = permanentTransformation(base)?.colors ?? [];
  const baseDefinition = getCardDefinition(base.topCard.cardId);
  if (currentColors.length === 0 || !baseDefinition) {
    return undefined;
  }
  const requiredColors = (getCardDefinition(cardId)?.evoCosts ?? [])
    .filter((cost) => cost.level === baseDefinition.level)
    .map((cost) => cost.color);
  const matchedPrintedColor = requiredColors.some((color) => baseDefinition.colors.includes(color));
  const matchesCurrentColor = requiredColors.some((color) => currentColors.includes(color));
  return matchedPrintedColor && !matchesCurrentColor ? currentColors : undefined;
}
