import type { GameEngine } from "#api/engine/GameEngine";
import { prospectiveColorWaiver } from "#api/engine/effects/interpreter/actions/prospectiveColorWaiver";
import { buildEffectContext, cardSourceOf } from "#api/engine/gameEngine/effectContext";
import { peekCheckedCard } from "#api/engine/security/checkedCard";

type Params = { engine: GameEngine; instanceId: string };

export function hasPrintedColorWaiver({ engine, instanceId }: Params): boolean {
  const checked = peekCheckedCard(engine.state, instanceId);
  if (checked !== undefined) {
    return prospectiveColorWaiver(buildEffectContext(engine, cardSourceOf(engine, checked.card), {}), checked.card);
  }
  for (const player of engine.state.players) {
    const card = player?.hand.find((handCard) => handCard.instanceId === instanceId);
    if (card !== undefined) {
      return prospectiveColorWaiver(buildEffectContext(engine, cardSourceOf(engine, card), {}), card);
    }
  }
  return false;
}
