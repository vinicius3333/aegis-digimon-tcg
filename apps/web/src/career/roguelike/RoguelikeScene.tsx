import type { ReactNode } from "react";
import { arenaScene } from "@/career/roguelike/arenaScene";
import { CareerNoticeSlot } from "@/career/shell/CareerNoticeSlot";
import { CareerScene } from "@/career/shell/CareerScene";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import "@/career/fight/fight.css";

type Props = { stage?: ReactNode; children: ReactNode };

export function RoguelikeScene({ stage, children }: Props) {
  return (
    <CareerScene className="career-fight arena-run" image={arenaScene}>
      {stage ? <div className="arena-stage">{stage}</div> : null}
      <div className="career-fight__panel" onKeyDown={moveMenuFocus}>
        {children}
        <CareerNoticeSlot />
      </div>
    </CareerScene>
  );
}
