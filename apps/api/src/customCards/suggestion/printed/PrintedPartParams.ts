import type { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";

export type PrintedPartParams = {
  clause: FoldedClause;
  subject?: Target;
  isContinuous?: boolean;
  cardPlace?: CardPlace;
};
