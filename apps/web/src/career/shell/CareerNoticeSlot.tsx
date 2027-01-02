import { useContext } from "react";
import { CareerNoticeSlots } from "@/career/shell/CareerNoticeSlots";

type Props = { floating?: boolean };

export function CareerNoticeSlot({ floating }: Props) {
  return (
    <div ref={useContext(CareerNoticeSlots)} className="career-notice-slot" data-floating={floating || undefined} />
  );
}
