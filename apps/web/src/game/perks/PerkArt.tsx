import { findPerk } from "@aegis/shared/roguelike/findPerk";
import type { Perk } from "@aegis/shared/roguelike/Perk";
import { PerkSymbol } from "@/game/perks/symbols/PerkSymbol";
import "@/game/perks/perks.css";

type Props = { perk: Perk };

export function PerkArt({ perk }: Props) {
  return (
    <span className="perk-panel perk-art" data-kind={findPerk(perk)!.kind} aria-hidden="true">
      <PerkSymbol perk={perk} />
    </span>
  );
}
