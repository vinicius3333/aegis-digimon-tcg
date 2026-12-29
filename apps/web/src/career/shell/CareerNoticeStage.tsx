import { useCallback, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CareerNoticeSlots } from "@/career/shell/CareerNoticeSlots";

type Props = { notice: ReactNode; children: ReactNode; preferFloating?: boolean };

export function CareerNoticeStage({ notice, children, preferFloating }: Props) {
  const [slots, setSlots] = useState<readonly HTMLElement[]>([]);
  const addSlot = useCallback((slot: HTMLElement | null) => {
    if (!slot) {
      return;
    }
    setSlots((current) => [...current, slot]);
    return () => setSlots((current) => current.filter((entry) => entry !== slot));
  }, []);
  const visible = slots.filter(isSlotOnScreen);
  const floating = preferFloating ? visible.find((slot) => slot.hasAttribute("data-floating")) : undefined;
  const nearest = floating ?? visible.at(-1);
  return (
    <CareerNoticeSlots value={addSlot}>
      {children}
      {nearest ? createPortal(notice, nearest) : null}
    </CareerNoticeSlots>
  );
}

function isSlotOnScreen(slot: HTMLElement): boolean {
  return slot.parentElement?.checkVisibility?.({ visibilityProperty: true }) ?? true;
}
