import { RouletteBonus } from "@aegis/shared/roguelike/RouletteBonus";
import type { ReactNode } from "react";
import { SymbolCard } from "@/game/perks/symbols/SymbolCard";
import { SymbolOver } from "@/game/perks/symbols/SymbolOver";
import { SymbolShield } from "@/game/perks/symbols/SymbolShield";

export const rouletteSymbols: Record<RouletteBonus, ReactNode> = {
  [RouletteBonus.CARDS.value]: (
    <SymbolOver behind={<SymbolCard x={42} y={29} turn={14} isSolid />}>
      <SymbolCard x={25} y={34} turn={-8} isSolid />
    </SymbolOver>
  ),
  [RouletteBonus.MEMORY.value]: (
    <>
      <circle cx="32" cy="32" r="25" />
      <circle data-solid cx="32" cy="32" r="15" />
    </>
  ),
  [RouletteBonus.SECURITY.value]: <SymbolShield isSolid />,
};
