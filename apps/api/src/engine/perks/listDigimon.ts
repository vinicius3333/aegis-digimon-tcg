import type { Permanent } from "@aegis/shared/schema/Permanent";
import { CardKind } from "@aegis/shared/schema/enums";
import { definitionOf } from "#api/engine/cards/cardData";
import { effectiveKinds } from "#api/engine/effects/continuous/effective";
import type { PerkContext } from "#api/engine/perks/PerkContext";

const digimonKinds: readonly CardKind[] = [CardKind.Digimon, CardKind.DigiEgg];

export function listDigimon({ engine, seat }: PerkContext): Permanent[] {
  return (engine.state.players[seat]?.battleArea ?? []).filter(
    ({ permanentId, topCard }) =>
      topCard !== undefined &&
      effectiveKinds(engine.continuous, permanentId, definitionOf(topCard).kinds).some((kind) =>
        digimonKinds.includes(kind),
      ),
  );
}
