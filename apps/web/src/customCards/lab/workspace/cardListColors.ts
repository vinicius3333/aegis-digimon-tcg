import { CardColor } from "@aegis/shared/schema/enums";

export const cardListColors = Object.values(CardColor).filter((color) => color !== CardColor.None);
