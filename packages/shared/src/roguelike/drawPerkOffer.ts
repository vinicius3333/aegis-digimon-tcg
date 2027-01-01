import { listPerks } from "#shared/roguelike/listPerks";
import type { Perk } from "#shared/roguelike/Perk";
import { PerkKind } from "#shared/roguelike/PerkKind";
import { roguelikeRules } from "#shared/roguelike/roguelikeRules";

type Params = { kind?: PerkKind; hasLegendary?: boolean; excluded: readonly Perk[]; random: () => number };

export function drawPerkOffer({ kind = PerkKind.MAIN.value, hasLegendary = false, excluded, random }: Params): Perk[] {
  const { offerSize } = roguelikeRules;
  const draw = (from: PerkKind, count: number) => {
    const left = listPerks(from).filter((perk) => !excluded.includes(perk));
    return Array.from(
      { length: Math.min(count, left.length) },
      () => left.splice(Math.floor(random() * left.length), 1)[0]!,
    );
  };
  return hasLegendary ? [...draw(kind, offerSize - 1), ...draw(PerkKind.LEGENDARY.value, 1)] : draw(kind, offerSize);
}
