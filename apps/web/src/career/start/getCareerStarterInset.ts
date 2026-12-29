import type { CityInset } from "@/career/city/scene/CityInset";

const HEADER = 112;
const GAP = 12;
const SIDE_PANEL_HEIGHT = 500;

type Size = { width: number; height: number };

type Params = { screen: Size; panel: Size };

export function getCareerStarterInset({ screen, panel }: Params): CityInset | undefined {
  if (screen.height === 0 || panel.height === 0) {
    return undefined;
  }
  const isBeside = screen.width > screen.height && screen.height <= SIDE_PANEL_HEIGHT;
  return {
    top: HEADER,
    right: isBeside ? panel.width + GAP * 2 : GAP,
    bottom: isBeside ? GAP : panel.height + GAP,
    left: GAP,
  };
}
