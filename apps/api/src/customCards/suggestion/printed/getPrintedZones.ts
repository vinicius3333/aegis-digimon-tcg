import type { ZoneRef } from "@aegis/shared/effects/ir/filters/zones";

export function getPrintedZones(source: string | undefined): ZoneRef[] {
  if (source === "hand or trash" || source === "trash or hand") {
    return ["hand", "trash"];
  }
  return source === "hand" ? ["hand"] : ["trash"];
}
