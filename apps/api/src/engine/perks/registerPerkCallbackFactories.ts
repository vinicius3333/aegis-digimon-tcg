import type { EvoCostMatch, PlayCostFacts } from "#api/engine/effects/modifiers";
import type { GameEngine } from "#api/engine/GameEngine";
import { PerkCallbackKind } from "#api/engine/perks/PerkCallbackKind";
import type { PerkCostTarget } from "#api/engine/perks/PerkCostTarget";

type Params = { engine: GameEngine };

export function registerPerkCallbackFactories({ engine }: Params): void {
  engine.runtimeCallbacks.registerFactory({
    key: PerkCallbackKind.PLAY_COST_MATCH.value,
    create: (payload) => {
      const { seat, minLevel, kinds } = readTarget(payload);
      return ({ def, controllerSeat }: PlayCostFacts) =>
        controllerSeat === seat && def.kinds.some((kind) => kinds.includes(kind)) && (def.level ?? 0) >= minLevel;
    },
  });
  engine.runtimeCallbacks.registerFactory({
    key: PerkCallbackKind.DIGIVOLVE_COST_MATCH.value,
    create: (payload) => {
      const { seat, minLevel } = readTarget(payload);
      return ({ target, into }: EvoCostMatch) => target.controllerSeat === seat && (into?.level ?? 0) >= minLevel;
    },
  });
}

function readTarget(payload: unknown): PerkCostTarget {
  const target = payload as PerkCostTarget | null | undefined;
  if ((target?.seat !== 0 && target?.seat !== 1) || !Number.isFinite(target.minLevel) || !Array.isArray(target.kinds)) {
    throw new Error("Invalid perk cost payload");
  }
  return target;
}
