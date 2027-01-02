import type { CityInset } from "@/career/city/scene/CityInset";

const BAR = 56;
const MENU_SHARE = { medium: 0.48, wide: 0.45 } as const;
const NARROW_WIDTH = 640;
const MEDIUM_WIDTH = 900;
const MENU = { tallest: 370, share: 0.44 } as const;
const CARD_FOOT_SHARE = 0.045;

type Params = { width: number; height: number };

export function getCityBackdropInset({ width, height }: Params): CityInset {
  if (width > NARROW_WIDTH) {
    const share = width > MEDIUM_WIDTH ? MENU_SHARE.wide : MENU_SHARE.medium;
    return { top: BAR, right: width * share, bottom: height * CARD_FOOT_SHARE, left: 0 };
  }
  return { top: BAR, right: 0, bottom: Math.min(MENU.tallest, height * MENU.share), left: 0 };
}
