import { careerRegions } from "@aegis/shared/career/careerRegions";
import type { TranslationKey } from "@/i18n/translationTypes";

const milestones: Partial<Record<number, TranslationKey>> = {
  5: "career.place.residents5",
  10: "career.place.residents10",
  20: "career.place.residents20",
  [careerRegions.flatMap((region) => region.foes).length + 1]: "career.place.residentsAll",
};

type Params = { residents: number };

export function getResidentMilestoneKey({ residents }: Params): TranslationKey | undefined {
  return milestones[residents];
}
