import { useRef, type CSSProperties, type PointerEvent } from "react";
import { getPackLean } from "@/career/boosters/getPackLean";
import { openingPreference } from "@/career/boosters/openingPreference";
import { CareerCardFace } from "@/career/CareerCardFace";
import { getShineShift } from "@/career/foil/getShineShift";
import { motionPreference } from "@/design/motion/motionPreference";
import { getCardDetailFinish } from "@/game/overlay/viewer/cardFoil/getCardDetailFinish";
import "@/career/foil/foil.css";

type Props = { cardId: string; artId?: string; order?: number };

export function CareerFoilCard({ cardId, artId, order = 0 }: Props) {
  const lean = useRef<HTMLSpanElement>(null);
  const { foil } = openingPreference.useOptions();
  const isReduced = motionPreference.useReduced();
  if (!foil) {
    return <CareerCardFace cardId={cardId} artId={artId} decorative />;
  }

  function follow(event: PointerEvent<HTMLElement>) {
    if (lean.current && !isReduced) {
      const point = { x: event.clientX, y: event.clientY, box: event.currentTarget.getBoundingClientRect() };
      lean.current.style.transform = getPackLean(point);
      lean.current.style.setProperty("--shine-shift", getShineShift(point));
    }
  }

  function settle() {
    lean.current?.style.removeProperty("transform");
    lean.current?.style.removeProperty("--shine-shift");
  }

  return (
    <span
      className="career-foil"
      data-finish={getCardDetailFinish({ cardId, artId }).value}
      style={{ "--order": order } as CSSProperties}
      onPointerDown={follow}
      onPointerMove={follow}
      onPointerUp={settle}
      onPointerLeave={settle}
      onPointerCancel={settle}
    >
      <span ref={lean} className="career-foil__lean">
        <CareerCardFace cardId={cardId} artId={artId} decorative />
        <i className="career-foil__shine" />
      </span>
    </span>
  );
}
