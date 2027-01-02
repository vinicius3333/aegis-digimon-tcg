import { getCardDefinition } from "@aegis/shared/cards/registry";

type Params = { cardIds: readonly string[] };

export function getCareerAceCardId({ cardIds }: Params): string | undefined {
  let ace: { cardId: string; level: number; playCost: number } | undefined;
  for (const cardId of cardIds) {
    const { level = 0, playCost = 0 } = getCardDefinition(cardId) ?? {};
    if (!ace || level > ace.level || (level === ace.level && playCost >= ace.playCost)) {
      ace = { cardId, level, playCost };
    }
  }
  return ace?.cardId;
}
