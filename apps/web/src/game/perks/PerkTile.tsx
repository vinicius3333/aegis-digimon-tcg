import { findPerk } from "@aegis/shared/roguelike/findPerk";
import type { Perk } from "@aegis/shared/roguelike/Perk";
import { PerkSymbol } from "@/game/perks/symbols/PerkSymbol";
import "@/game/perks/perks.css";

type Props = { perk: Perk; size: number };

export function PerkTile({ perk, size }: Props) {
  return (
    <span
      className="career-hud-icon perk-panel perk-tile"
      data-kind={findPerk(perk)!.kind}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <PerkSymbol perk={perk} />
    </span>
  );
}
