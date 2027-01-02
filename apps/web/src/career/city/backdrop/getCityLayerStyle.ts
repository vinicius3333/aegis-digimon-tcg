import type { CSSProperties } from "react";
import type { CityLayerBox, CityLayers } from "@/career/city/backdrop/CityLayers";

type Params = {
  layer: CityLayerBox;
  picture: CityLayers["picture"];
  sheet: CityLayers["sheet"];
};

function getPlace({ offset, part, whole }: { offset: number; part: number; whole: number }): string {
  return `${whole === part ? 0 : (offset / (whole - part)) * 100}%`;
}

export function getCityLayerStyle({ layer, picture, sheet }: Params): CSSProperties {
  const { x, y, width, height, sheetX, sheetY } = layer;
  const [sheetWidth, sheetHeight] = sheet;
  return {
    top: `${(y / picture[1]) * 100}%`,
    left: `${(x / picture[0]) * 100}%`,
    width: `${(width / picture[0]) * 100}%`,
    height: `${(height / picture[1]) * 100}%`,
    "--sheet-size": `${(sheetWidth / width) * 100}% ${(sheetHeight / height) * 100}%`,
    "--sheet-place": `${getPlace({ offset: sheetX, part: width, whole: sheetWidth })} ${getPlace({ offset: sheetY, part: height, whole: sheetHeight })}`,
  } as CSSProperties;
}
