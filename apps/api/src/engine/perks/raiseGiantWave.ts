import { countTurnsToGiantWave } from "@aegis/shared/roguelike/countTurnsToGiantWave";
import { Perk } from "@aegis/shared/roguelike/Perk";
import type { Seat } from "@aegis/shared/schema/enums";
import { closeEventBatch } from "#api/engine/perks/closeEventBatch";
import { listSmallDigimon } from "#api/engine/perks/listSmallDigimon";
import type { PerkContext } from "#api/engine/perks/PerkContext";

const seats: readonly Seat[] = [0, 1];

export async function raiseGiantWave({ engine, seat }: PerkContext): Promise<void> {
  if (countTurnsToGiantWave(engine.state.turnCount) > 0) {
    return;
  }
  engine.hooks.emit({ kind: "perkTriggered", seat, perk: Perk.GIANT_WAVE.value });
  await closeEventBatch();
  const maxLevel = Perk.GIANT_WAVE.numbers.level;
  await engine.primitives.returnToHand(seats.flatMap((owner) => listSmallDigimon({ engine, seat: owner, maxLevel })));
}
