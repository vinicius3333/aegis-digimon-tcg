import type { CardDefinition } from "#shared/cards/types";
import type { CustomCardIdentity } from "#shared/customCards/CustomCardIdentity";
import type { DigivolutionRequirement } from "#shared/effects/ir/requirements/digivolve";

export interface CustomCardDefinition extends CardDefinition {
  custom: CustomCardIdentity;
  gradeDigivolution?: DigivolutionRequirement;
}
