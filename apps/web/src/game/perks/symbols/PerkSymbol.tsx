import { findPerk } from "@aegis/shared/roguelike/findPerk";
import type { Perk } from "@aegis/shared/roguelike/Perk";
import { perkSymbols } from "@/game/perks/symbols/perkSymbols";
import "@/game/perks/symbols/perkSymbol.css";

type Props = { perk: Perk };

export function PerkSymbol({ perk }: Props) {
  return (
    <svg className="perk-symbol" viewBox="0 0 64 64" aria-hidden="true">
      {perkSymbols[perk]?.(findPerk(perk)!.numbers)}
    </svg>
  );
}
