import { useRef, type PointerEvent } from "react";
import { getPackLean } from "@/career/boosters/getPackLean";
import { openingPreference } from "@/career/boosters/openingPreference";
import { motionPreference } from "@/design/motion/motionPreference";
import "@/career/boosters/livePack.css";

type Props = { coverUrl: string; isPressed?: boolean };

export function CareerLivePack({ coverUrl, isPressed }: Props) {
  const lean = useRef<HTMLSpanElement>(null);
  const { foil } = openingPreference.useOptions();
  const isReduced = motionPreference.useReduced();
  const isMoving = foil && !isReduced;

  function follow(event: PointerEvent<HTMLElement>) {
    if (lean.current && isMoving) {
      const box = event.currentTarget.getBoundingClientRect();
      lean.current.style.transform = getPackLean({ x: event.clientX, y: event.clientY, box });
    }
  }

  function settle() {
    lean.current?.style.removeProperty("transform");
  }

  return (
    <span
      className="career-live-pack"
      data-pressed={isPressed || undefined}
      data-moving={isMoving || undefined}
      onPointerDown={follow}
      onPointerMove={follow}
      onPointerUp={settle}
      onPointerLeave={settle}
      onPointerCancel={settle}
    >
      <span className="career-live-pack__float">
        <span ref={lean} className="career-live-pack__lean">
          <img src={coverUrl} alt="" width={768} height={1296} draggable={false} />
          <i className="career-live-pack__wrap" />
          {isMoving ? <i className="career-sheen" /> : null}
        </span>
      </span>
    </span>
  );
}
