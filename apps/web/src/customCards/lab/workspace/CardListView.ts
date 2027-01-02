import type { CardColor, CardKind } from "@aegis/shared/schema/enums";
import type { CardListOrder } from "@/customCards/lab/workspace/CardListOrder";

export type CardListView = {
  order: CardListOrder;
  color?: CardColor;
  kind?: CardKind;
  level?: number | "none";
};
