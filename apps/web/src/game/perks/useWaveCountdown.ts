import { countTurnsToGiantWave } from "@aegis/shared/roguelike/countTurnsToGiantWave";
import { Perk } from "@aegis/shared/roguelike/Perk";
import type { TranslationKey } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";

const nearLabels: Record<number, TranslationKey> = { 0: "perk.giant-wave.now", 1: "perk.giant-wave.next" };

export function useWaveCountdown(turnCount: number) {
  const { t } = useTranslation();
  return (perk: Perk) => {
    if (perk !== Perk.GIANT_WAVE.value) {
      return undefined;
    }
    const turns = countTurnsToGiantWave(turnCount);
    return { turns, label: t(nearLabels[turns] ?? "perk.giant-wave.turns", { turns }) };
  };
}
