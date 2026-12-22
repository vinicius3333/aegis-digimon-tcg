import type { Permanent } from "@aegis/shared";
import { attackTargetIdsOf, canAttackPlayerWith } from "../../boardModel";

export function getAttackPreviewTarget({ attacker, vortex }: { attacker: Permanent | undefined; vortex: boolean }): {
  security: boolean;
  permanentId?: string;
} {
  const security = canAttackPlayerWith(attacker, vortex);
  const targetIds = attackTargetIdsOf(attacker, vortex);
  if (security) {
    return { security: targetIds.length === 0 };
  }
  return { security: false, permanentId: targetIds.length === 1 ? targetIds[0] : undefined };
}
