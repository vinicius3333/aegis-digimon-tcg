import type { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import type { ReplacementEvent } from "@aegis/shared/effects/ir/actions/replacement";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";

export type ReadingContext = {
  subject?: Target;
  hasUnclearSubject?: boolean;
  isAttacker?: boolean;
  event?: ReplacementEvent;
  cardPlace?: CardPlace;
};
