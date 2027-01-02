import type { GameEngine } from "#api/engine/GameEngine";
import { listPerksInPlay } from "#api/engine/perks/listPerksInPlay";
import { perkEffects } from "#api/engine/perks/perkEffects";

type Params = { engine: GameEngine; permanentId: string | undefined };

export async function runPerkPlay({ engine, permanentId }: Params): Promise<void> {
  for (const { perk, seat } of listPerksInPlay(engine.state)) {
    const permanent = permanentId ? engine.access.permanentById(permanentId) : undefined;
    if (permanent?.topCard && permanent.controllerSeat === seat && !engine.state.gameOver) {
      await perkEffects[perk].play?.({ engine, seat, permanent });
    }
  }
}
