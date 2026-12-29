import type { CSSProperties, ReactNode } from "react";
import { CityBackdrop } from "@/career/city/backdrop/CityBackdrop";
import { coveringPlaces } from "@/career/city/backdrop/coveringPlaces";
import { getCityBackdropPlace } from "@/career/city/backdrop/getCityBackdropPlace";
import { getCityBackdropStyle } from "@/career/city/backdrop/getCityBackdropStyle";
import { getTallStillPath } from "@/career/getTallStillPath";
import { getCareerSceneStyle } from "@/career/shell/getCareerSceneStyle";
import { useDarkMode } from "@/design/darkMode";

type Props = { image: string; className?: string; style?: CSSProperties; children: ReactNode };

export function CareerScene({ image, className = "", style, children }: Props) {
  const isDark = useDarkMode();
  const place = getCityBackdropPlace({ image, className });
  return (
    <div
      className={`career-scene ${className}`.trimEnd()}
      data-tall={getTallStillPath({ path: image }) ? true : undefined}
      data-backdrop={place}
      data-cover={place && coveringPlaces.has(place) ? true : undefined}
      style={{
        ...getCareerSceneStyle({ image, isDark }),
        ...(place ? getCityBackdropStyle({ place, isDark }) : undefined),
        ...style,
      }}
    >
      {place ? <CityBackdrop place={place} /> : null}
      <div className="career-scene__body">{children}</div>
    </div>
  );
}
