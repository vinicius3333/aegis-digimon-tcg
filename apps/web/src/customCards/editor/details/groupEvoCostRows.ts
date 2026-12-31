import type { EvoCost } from "@aegis/shared/cards/types";
import type { CardColor } from "@aegis/shared/schema/enums";
import { evoCostColors } from "@/customCards/face/evoCostColors";

export type EvoCostRow = Omit<EvoCost, "color"> & { start: number; colors: readonly CardColor[] };

export function groupEvoCostRows(costs: readonly EvoCost[]): EvoCostRow[] {
  const rows: EvoCostRow[] = [];
  let start = 0;
  while (start < costs.length) {
    const { color, level, memoryCost } = costs[start]!;
    const run = costs.slice(start, start + evoCostColors.length);
    const hasAllColors = evoCostColors.every((expected, offset) => {
      const cost = run[offset];
      return cost?.color === expected && cost.level === level && cost.memoryCost === memoryCost;
    });
    const colors = hasAllColors ? evoCostColors : [color];
    rows.push({ start, colors, level, memoryCost });
    start += colors.length;
  }
  return rows;
}
