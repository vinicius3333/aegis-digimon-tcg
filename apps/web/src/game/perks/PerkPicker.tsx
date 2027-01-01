import type { Perk } from "@aegis/shared/roguelike/Perk";
import { useRef, useState } from "react";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { playSound } from "@/design/sound";
import { PerkCard } from "@/game/perks/PerkCard";

const MISCLICK_GUARD_MS = 400;

type Props = { perks: readonly Perk[]; isBusy?: boolean; onChoose: (perk: Perk) => void };

export function PerkPicker({ perks, isBusy = false, onChoose }: Props) {
  const openedAt = useRef(performance.now());
  const [chosen, setChosen] = useState<Perk>();
  const marked = perks.find((perk) => perk === chosen);

  function choose(perk: Perk) {
    if (isBusy || performance.now() - openedAt.current < MISCLICK_GUARD_MS) {
      return;
    }
    playSound("confirm");
    setChosen(perk);
    onChoose(perk);
  }

  return (
    <div className="perk-picker" onKeyDown={moveMenuFocus}>
      {perks.map((perk, position) => (
        <PerkCard
          key={perk}
          perk={perk}
          position={position}
          isChosen={perk === marked}
          isPassed={marked !== undefined && perk !== marked}
          onChoose={() => choose(perk)}
        />
      ))}
    </div>
  );
}
