import type { ReactNode } from "react";
import { careerShopkeeper } from "@/career/careerShopkeeper";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { CareerScene } from "@/career/shell/CareerScene";
import { CareerTalk } from "@/career/talk/CareerTalk";
import "@/career/start/start.css";

type Props = { line: string; children: ReactNode };

export function CareerWelcome({ line, children }: Props) {
  return (
    <CareerScene className="career-welcome" image={getCityStillPath({ name: "stage-new" })}>
      <CareerTalk name={careerShopkeeper.name} line={line}>
        {children}
      </CareerTalk>
    </CareerScene>
  );
}
