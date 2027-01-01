import type { CareerFoe } from "@aegis/shared/career/CareerRegion";
import { COLORS, colorKey } from "@/design/theme";

type Params = { foe: CareerFoe };

export function getCareerFoeColor({ foe }: Params): string {
  return COLORS[colorKey(foe.colors[0]!)].base;
}
