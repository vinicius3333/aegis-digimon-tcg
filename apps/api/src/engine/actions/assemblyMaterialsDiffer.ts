import { canAssignDistinctColors, type AssemblyMaterial, type CardDefinition } from "@aegis/shared";
import { canAssignDistinctNames } from "@aegis/shared/cards/canAssignDistinctNames";

export function assemblyMaterialsDiffer(materials: CardDefinition[], slot: AssemblyMaterial): boolean {
  if (slot.differentLevels === true) {
    const levels = materials.map((m) => m.level);
    if (levels.some((l) => l === undefined)) return false;
    if (new Set(levels).size !== levels.length) return false;
  }
  if (slot.differentNames === true && !canAssignDistinctNames(materials)) return false;
  if (slot.differentColors === true && !canAssignDistinctColors(materials.map((m) => m.colors))) return false;
  if (slot.differentCardNumbers === true) {
    const cardNumbers = materials.map((m) => m.cardId);
    if (new Set(cardNumbers).size !== cardNumbers.length) return false;
  }
  return true;
}
