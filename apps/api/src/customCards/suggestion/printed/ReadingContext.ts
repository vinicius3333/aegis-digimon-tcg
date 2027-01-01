import type { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import type { ReplacementEvent } from "@aegis/shared/effects/ir/actions/replacement";
import type { SubTriggerEvent } from "@aegis/shared/effects/ir/actions/subTrigger";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";

export type ReadingContext = {
  subject?: Target;
  defender?: Target;
  group?: Target;
  hasUnclearSubject?: boolean;
  isAttacker?: boolean;
  isOtherLeaving?: boolean;
  event?: ReplacementEvent;
  watched?: SubTriggerEvent;
  isBreeding?: boolean;
  cardPlace?: CardPlace;
  isInSecurity?: boolean;
};
