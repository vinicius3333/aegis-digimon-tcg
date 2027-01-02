import { CardKind } from "#shared/schema/enums";

const kindOrder = [CardKind.DigiEgg, CardKind.Digimon, CardKind.Tamer, CardKind.Option];

export function getCustomCardKindRank(kind: CardKind): number {
  return kindOrder.indexOf(kind);
}
