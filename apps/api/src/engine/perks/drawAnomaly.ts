import { listPerks } from "@aegis/shared/roguelike/listPerks";
import { PerkKind } from "@aegis/shared/roguelike/PerkKind";
import type { GameEngine } from "#api/engine/GameEngine";

export function drawAnomaly({ state, rngForSeat }: GameEngine): void {
  if (!state.perks || !rngForSeat) {
    return;
  }
  const anomalies = listPerks(PerkKind.ANOMALY.value);
  state.perks.anomaly = anomalies[Math.floor(rngForSeat(0)() * anomalies.length)] ?? "";
}
