import type { CSSProperties, RefObject } from "react";
import { CareerCharm } from "@/career/portrait/CareerCharm";
import { careerStoneSpots } from "@/career/rivalStage/careerStoneSpots";
import { useStandeeReady } from "@/career/rivalStage/useStandeeReady";
import { CareerStandee } from "@/career/standee/CareerStandee";
import "@/career/rivalStage/rivalStage.css";

type Props = {
  ref: RefObject<HTMLDivElement | null>;
  regionId: string;
  name: string;
  hasRoom: boolean;
  color?: string;
  isBeaten?: boolean;
};

export function CareerRivalStage({ ref, regionId, name, hasRoom, color, isBeaten }: Props) {
  const isReady = useStandeeReady(name);
  const spot = careerStoneSpots[regionId] ?? { x: 0.5, y: 0.9 };
  return (
    <div
      ref={ref}
      className="career-rival-stage"
      data-standing={hasRoom || undefined}
      data-ready={isReady || undefined}
      data-beaten={isBeaten || undefined}
      data-lit={color ? true : undefined}
      style={{ "--stone-column": spot.x, "--stone-row": spot.y, "--rival-color": color } as CSSProperties}
    >
      {hasRoom ? <CareerStandee name={name} /> : <CareerCharm name={name} />}
    </div>
  );
}
