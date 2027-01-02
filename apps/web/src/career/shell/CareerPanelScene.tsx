import type { ReactNode } from "react";
import { CareerNoticeSlot } from "@/career/shell/CareerNoticeSlot";
import { CareerScene } from "@/career/shell/CareerScene";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";

type Props = {
  image: string;
  label: string;
  stage?: ReactNode;
  detail?: ReactNode;
  children: ReactNode;
  floatingNotice?: boolean;
};

export function CareerPanelScene({ image, label, stage, detail, children, floatingNotice }: Props) {
  return (
    <CareerScene className="career-desk" image={image}>
      {stage}
      <section className="career-window career-desk__window" aria-label={label} onKeyDown={moveMenuFocus}>
        {children}
        {floatingNotice ? null : <CareerNoticeSlot />}
      </section>
      {detail}
      {floatingNotice ? <CareerNoticeSlot floating /> : null}
    </CareerScene>
  );
}
