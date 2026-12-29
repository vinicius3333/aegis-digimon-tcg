import type { CSSProperties } from "react";
import { CityBackdropPlace } from "@/career/city/backdrop/CityBackdropPlace";
import { CityBackdropScene } from "@/career/city/backdrop/CityBackdropScene";
import { citySprites } from "@/career/city/backdrop/citySprites";
import { getCityBackdropPath } from "@/career/city/backdrop/getCityBackdropPath";
import { getCityLayers } from "@/career/city/backdrop/getCityLayers";
import { useDarkMode } from "@/design/darkMode";
import "@/career/city/backdrop/backdrop.css";
import "@/career/city/backdrop/cityLife.css";

const rainyPlaces: readonly CityBackdropPlace[] = [
  CityBackdropPlace.DRILL_TUNNEL.value,
  CityBackdropPlace.FACTORIAL_TOWN.value,
  CityBackdropPlace.MOUNT_INFINITY.value,
  CityBackdropPlace.BACK_DIMENSION.value,
];

type Props = { place: CityBackdropPlace };

export function CityBackdrop({ place }: Props) {
  const isDark = useDarkMode();
  const hasRain = rainyPlaces.includes(place);
  const own = getCityLayers(place);
  const low = place === CityBackdropPlace.DECKS.value ? getCityLayers(CityBackdropPlace.LAB.value) : undefined;
  return (
    <div className="city-view" aria-hidden="true">
      <div className="city-view__frame">
        {own ? (
          <>
            <CityBackdropScene
              layers={own.wide}
              path={getCityBackdropPath({ place, isDark })}
              view="wide"
              hasRain={hasRain}
            />
            <CityBackdropScene
              layers={own.tall}
              path={getCityBackdropPath({ place, isDark, isTall: true })}
              view="tall"
              hasRain={hasRain}
            />
          </>
        ) : null}
        {low ? (
          <CityBackdropScene
            layers={low.wide}
            path={getCityBackdropPath({ place: CityBackdropPlace.LAB.value, isDark })}
            view="low"
          />
        ) : null}
        <i className="city-view__shadow" />
        <i className="city-view__shadow" data-second />
        <div className="city-view__subject">
          {citySprites[place].map(({ kind, x, y, size, delay }) => (
            <i
              key={`${x} ${y}`}
              className={`city-view__${kind}`}
              style={{ "--x": `${x}%`, "--y": `${y}%`, "--size": `${size}%`, "--delay": `${delay}s` } as CSSProperties}
            />
          ))}
        </div>
      </div>
      <i className="city-view__sun" />
    </div>
  );
}
