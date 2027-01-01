import type { CustomCardFacts } from "@aegis/shared/customCards/CustomCardFacts";
import type { CardColor } from "@aegis/shared/schema/enums";
import { evoCostColors } from "@/customCards/face/evoCostColors";

type Params = Pick<CustomCardFacts, "evoCosts" | "gradeEvoCost">;
type Cost = { memoryCost: number; colors: CardColor[] };
export type EvoCostGroup = { label: string; costs: Cost[] };

export function groupEvoCosts({ evoCosts, gradeEvoCost }: Params): EvoCostGroup[] {
  const groups = new Map<number, EvoCostGroup>();
  for (const { color, level, memoryCost } of evoCosts) {
    const group: EvoCostGroup = groups.get(level) ?? { label: `Lv.${level}`, costs: [] };
    const cost = group.costs.find((entry) => entry.memoryCost === memoryCost);
    if (!cost) {
      group.costs.push({ memoryCost, colors: [color] });
    } else if (!cost.colors.includes(color)) {
      cost.colors.push(color);
    }
    groups.set(level, group);
  }
  if (!gradeEvoCost) {
    return [...groups.values()];
  }
  const { grade, memoryCost } = gradeEvoCost;
  return [...groups.values(), { label: grade, costs: [{ memoryCost, colors: [...evoCostColors] }] }];
}
