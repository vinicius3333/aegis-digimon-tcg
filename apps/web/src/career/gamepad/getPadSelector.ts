import type { PadRole } from "@/career/gamepad/PadRole";

export function getPadSelector(role: PadRole): string {
  return `[data-pad~="${role}"]`;
}
