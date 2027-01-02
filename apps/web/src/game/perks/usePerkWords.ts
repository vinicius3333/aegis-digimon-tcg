import { findPerk } from "@aegis/shared/roguelike/findPerk";
import type { Perk } from "@aegis/shared/roguelike/Perk";
import { getPerkKeywordLabel } from "@/game/perks/getPerkKeywordLabel";
import type { TranslationKey } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";

const shortTexts: Partial<Record<Perk, TranslationKey>> = {
  power: "perk.power.short",
  "fast-evolution": "perk.fast-evolution.short",
  resources: "perk.resources.short",
  tactics: "perk.tactics.short",
  swarm: "perk.swarm.short",
  rebirth: "perk.rebirth.short",
  impact: "perk.impact.short",
  "full-charge": "perk.full-charge.short",
  "little-giants": "perk.little-giants.short",
  "final-form": "perk.final-form.short",
};

export function usePerkWords() {
  const { t, locale } = useTranslation();
  return (perk: Perk) => {
    const { numbers, keywords } = findPerk(perk)!;
    const amounts = Object.fromEntries(
      Object.entries(numbers).map(([name, amount]) => [name, amount.toLocaleString(locale)]),
    );
    const keywordLabels = keywords.map((keyword) => getPerkKeywordLabel({ keyword, numbers }));
    const shortText = shortTexts[perk];
    return {
      name: t(`perk.${perk}.name`),
      text: t(`perk.${perk}.text`, amounts),
      short: shortText ? t(shortText, amounts) : keywordLabels.join(", ") || t(`perk.${perk}.text`, amounts),
      keywords: keywordLabels,
    };
  };
}
