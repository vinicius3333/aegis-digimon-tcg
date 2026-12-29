import { useEffect } from "react";
import type { CareerLock } from "@/career/home/CareerLock";
import { HudIcon } from "@/career/shell/HudIcon";

const SHOWN_MILLISECONDS = 4000;

type Props = { lock: CareerLock; onDismiss: () => void };

export function CareerHomeLock({ lock, onDismiss }: Props) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, SHOWN_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [lock, onDismiss]);

  return (
    <div className="career-toast">
      <p role="status">
        <HudIcon name="lock" size={20} />
        {lock.text}
      </p>
    </div>
  );
}
