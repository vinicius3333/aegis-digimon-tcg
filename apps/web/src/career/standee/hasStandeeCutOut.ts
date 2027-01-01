import { findStandeeShape } from "@/career/standee/findStandeeShape";
import { lockedStandee } from "@/career/standee/lockedStandee";

const frame = findStandeeShape(lockedStandee)?.outline;

export function hasStandeeCutOut(name: string): boolean {
  const outline = findStandeeShape(name)?.outline;
  return outline !== undefined && outline !== frame;
}
