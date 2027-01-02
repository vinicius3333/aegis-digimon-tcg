import { CardColor } from "#shared/schema/enums";

const colorOrder = [
  CardColor.Red,
  CardColor.Blue,
  CardColor.Yellow,
  CardColor.Green,
  CardColor.Black,
  CardColor.Purple,
  CardColor.White,
];

export function getCustomCardColorRank(colors: readonly CardColor[]): number {
  const rank = colorOrder.findIndex((color) => color === colors[0]);
  return rank < 0 ? colorOrder.length : rank;
}
