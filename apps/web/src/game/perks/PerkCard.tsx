import type { Perk } from "@aegis/shared/roguelike/Perk";
import type { CSSProperties } from "react";
import { PerkFace } from "@/game/perks/PerkFace";

type Props = {
  perk: Perk;
  position: number;
  isChosen: boolean;
  isPassed: boolean;
  onChoose: () => void;
};

export function PerkCard({ perk, position, isChosen, isPassed, onChoose }: Props) {
  return (
    <button
      type="button"
      className="perk-card"
      data-chosen={isChosen || undefined}
      data-passed={isPassed || undefined}
      style={{ "--perk-position": position } as CSSProperties}
      onClick={onChoose}
    >
      <PerkFace perk={perk} />
    </button>
  );
}
