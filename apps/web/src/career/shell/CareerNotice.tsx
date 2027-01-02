import type { ReactNode } from "react";
import type { cityStages } from "@/career/city/stills/cityStages";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { CareerScene } from "@/career/shell/CareerScene";

type Props = { still: (typeof cityStages)[number]["name"]; children: ReactNode };

export function CareerNotice({ still, children }: Props) {
  return (
    <CareerScene image={getCityStillPath({ name: still })}>
      <div className="career-window career-notice" role="status">
        {children}
      </div>
    </CareerScene>
  );
}
