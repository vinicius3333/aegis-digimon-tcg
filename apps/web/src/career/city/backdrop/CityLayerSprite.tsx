import type { CSSProperties } from "react";
import type { CityLayer, CityLayers } from "@/career/city/backdrop/CityLayers";
import { CityMotion } from "@/career/city/backdrop/CityMotion";
import { getCityLayerStyle } from "@/career/city/backdrop/getCityLayerStyle";
import { getCityWaveStrips } from "@/career/city/backdrop/getCityWaveStrips";

const STAGGER = 1.3;

type Props = { layer: CityLayer; order: number } & Pick<CityLayers, "picture" | "sheet">;

export function CityLayerSprite({ layer, order, picture, sheet }: Props) {
  const { motion } = layer;
  if (motion === CityMotion.FLAG.value) {
    return getCityWaveStrips(layer).map(({ box, lift, bend, liftDelay, bendDelay }) => (
      <i
        key={box.x}
        className="city-layer"
        data-motion={motion}
        style={
          {
            ...getCityLayerStyle({ layer: box, picture, sheet }),
            "--lift": `${lift}%`,
            "--bend": `${bend}deg`,
            "--lift-delay": `${liftDelay - order}s`,
            "--bend-delay": `${bendDelay - order}s`,
          } as CSSProperties
        }
      />
    ));
  }
  return (
    <i
      className="city-layer"
      data-motion={motion}
      style={
        {
          ...getCityLayerStyle({ layer, picture, sheet }),
          "--delay": `${-order * STAGGER}s`,
        } as CSSProperties
      }
    />
  );
}
