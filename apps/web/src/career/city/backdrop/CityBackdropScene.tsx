import type { CSSProperties } from "react";
import { CityLayerSprite } from "@/career/city/backdrop/CityLayerSprite";
import type { CityLayers } from "@/career/city/backdrop/CityLayers";

type Props = { layers: CityLayers; path: string; view: "wide" | "tall" | "low"; hasRain?: boolean };

function getFile({ path, part }: { path: string; part: string }): string {
  return `url(${path.replace(".webp", `${part}.webp`)})`;
}

export function CityBackdropScene({
  layers: { picture, sheet, skyHeight, layers, lights },
  path,
  view,
  hasRain,
}: Props) {
  return (
    <div
      className="city-view__scene"
      data-view={view}
      style={
        {
          "--plate": `url(${path})`,
          "--sheet": getFile({ path, part: "-moving" }),
          "--sky": getFile({ path, part: "-sky" }),
        } as CSSProperties
      }
    >
      {skyHeight > 0 ? (
        <div className="city-view__sky" style={{ height: `${(skyHeight / picture[1]) * 100}%` }}>
          <i className="city-view__clouds" />
          {hasRain ? (
            <>
              <i className="city-view__rain" />
              <i className="city-view__rain" data-second />
            </>
          ) : null}
        </div>
      ) : null}
      <i className="city-view__plate" />
      {layers.map((layer, order) => (
        <CityLayerSprite key={`${layer.x} ${layer.y}`} layer={layer} order={order} picture={picture} sheet={sheet} />
      ))}
      {lights.map(({ glow, x, y, size }, order) => (
        <i
          key={`${x} ${y}`}
          className="city-light"
          data-glow={glow}
          style={
            {
              top: `${(y / picture[1]) * 100}%`,
              left: `${(x / picture[0]) * 100}%`,
              width: `${(size / picture[0]) * 100}%`,
              "--delay": `${-order * 1.1}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
