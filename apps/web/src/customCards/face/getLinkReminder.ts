import { parseLinkCategories } from "@aegis/shared/cards/parseLinkCategories";
import { CardKind } from "@aegis/shared/schema/enums";

export function getLinkReminder(linkRequirement: string): string {
  const categories = parseLinkCategories(linkRequirement) ?? [];
  const named = new Set<CardKind>(categories.flatMap(({ hostKinds = [CardKind.Digimon] }) => hostKinds));
  const hosts = [CardKind.Digimon, CardKind.Tamer].filter((kind) => named.has(kind)).join(" or ");
  return `(Plug this card from the hand or battle area sideways into the specified ${hosts || CardKind.Digimon} in the battle area.)`;
}
