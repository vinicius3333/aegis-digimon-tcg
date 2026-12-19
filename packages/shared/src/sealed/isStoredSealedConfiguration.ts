import { GameRulesPolicy } from "#shared/sealed/GameRulesPolicy";
import type { SealedConfiguration } from "#shared/sealed/SealedContracts";

export function isStoredSealedConfiguration(value: unknown): value is SealedConfiguration {
  if (!value || typeof value !== "object") {
    return false;
  }
  const config = value as Partial<SealedConfiguration>;
  return (
    typeof config.setId === "string" &&
    config.packs === 6 &&
    typeof config.collationVersion === "string" &&
    typeof config.catalogVersion === "string" &&
    config.rulesVersion === GameRulesPolicy.SEALED.value &&
    typeof config.buildMinutes === "number" &&
    Number.isInteger(config.buildMinutes) &&
    config.buildMinutes >= 1 &&
    config.buildMinutes <= 120 &&
    typeof config.sideboardSeconds === "number" &&
    Number.isInteger(config.sideboardSeconds) &&
    config.sideboardSeconds >= 30 &&
    config.sideboardSeconds <= 300
  );
}
