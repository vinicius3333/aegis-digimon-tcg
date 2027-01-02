import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { useRef, type CSSProperties, type ReactNode } from "react";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerPad } from "@/career/gamepad/CareerPad";
import { useTrailStageSize } from "@/career/journey/trail/useTrailStageSize";
import { CareerHud } from "@/career/shell/CareerHud";
import type { CareerPlace } from "@/career/shell/CareerPlace";
import type { CareerSite } from "@/career/shell/CareerSite";
import { useHudScaleProperty } from "@/career/shell/useHudScaleProperty";
import { getCareerPath } from "@/career/getCareerPath";
import "@/career/shell/hud.css";
import "@/career/shell/shell.css";
import "@/career/shell/skin.css";
import "@/career/shell/motion.css";

type Props = {
  route: CareerRoute;
  place: CareerPlace;
  profile: CareerProfile | null | undefined;
  site: CareerSite;
  onExit: () => void;
  onNavigate: (route: CareerRoute) => void;
  onOpenGuide?: () => void;
  immersive?: boolean;
  children: ReactNode;
};

export function CareerShell({ children, immersive, ...hud }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);
  const { height } = useTrailStageSize(header);
  useHudScaleProperty();

  return (
    <div ref={root} className="career-shell" style={{ "--hud-space": `${height}px` } as CSSProperties}>
      {immersive ? null : <CareerHud ref={header} {...hud} />}
      <div id="aegis-main" className="career-shell__content" tabIndex={-1}>
        {children}
      </div>
      <CareerPad root={root} place={getCareerPath(hud.route)} />
    </div>
  );
}
