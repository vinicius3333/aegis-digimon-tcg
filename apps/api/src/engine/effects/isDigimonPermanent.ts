import type { Permanent } from "@aegis/shared/schema/Permanent";
import { CardKind } from "@aegis/shared/schema/enums";
import type { GameAccess } from "#api/engine/effects/context/gameAccess";

type Params = { game: GameAccess; permanent: Permanent | undefined };

export function isDigimonPermanent({ game, permanent }: Params): boolean {
  if (permanent?.topCard === undefined) {
    return false;
  }
  const definition = game.definitionOf(permanent.topCard);
  const kinds = game.effectiveKinds?.(permanent.permanentId, definition.kinds) ?? definition.kinds;
  if (kinds.includes(CardKind.Digimon)) {
    return true;
  }
  return permanent.inBreeding !== true && definition.kinds.includes(CardKind.DigiEgg);
}
