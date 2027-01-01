import { useMemo } from "react";
import { CityBackdropStage } from "@/career/city/scene/CityBackdropStage";
import type { CityInset } from "@/career/city/scene/CityInset";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { getNearestCityStage } from "@/career/city/stills/getNearestCityStage";
import { getThemedStillPath } from "@/career/getThemedStillPath";
import { ClientErrorBoundary } from "@/clientErrors/ClientErrorBoundary";
import { useDarkMode } from "@/design/darkMode";
import { isWebGlAvailable } from "@/game/arena3d/isWebGlAvailable";
import "@/career/city/scene/cityBackdrop.css";

const newCareer: readonly string[] = [];

type Props = { victories?: readonly string[]; inset?: CityInset; residentLimit?: number };

export function CareerCityBackdrop({ victories = newCareer, inset, residentLimit }: Props) {
  const isDark = useDarkMode();
  const canShowStage = useMemo(isWebGlAvailable, []);
  const name = getNearestCityStage({ victoryCount: victories.length });
  const still = getThemedStillPath({ path: getCityStillPath({ name }), isDark });

  return (
    <div className="city-backdrop" style={{ backgroundImage: `url(${still})` }}>
      {canShowStage ? (
        <ClientErrorBoundary fallback={null}>
          <CityBackdropStage victories={victories} inset={inset} residentLimit={residentLimit} isDark={isDark} />
        </ClientErrorBoundary>
      ) : null}
    </div>
  );
}
