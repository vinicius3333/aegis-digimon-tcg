import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { CardColor } from "@aegis/shared/schema/enums";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";

type VirtualBase = Extract<Action, { kind: "Digivolve" }>["virtualBase"];

export function getVirtualBase(cards: FoldedClause | undefined): VirtualBase {
  const [filter, ...alternatives] = cards?.filters ?? [];
  const { kind, colors, levels, ...others } = filter ?? {};
  const [level, ...otherLevels] = levels ?? [];
  const printed: readonly string[] = colors ?? [];
  const isPlain = alternatives.length === 0 && otherLevels.length === 0 && Object.keys(others).length === 0;
  return isPlain && kind?.join() === "Digimon" && printed.length === 1 && level !== undefined
    ? { level, colors: Object.values(CardColor).filter((color) => printed.includes(color)) }
    : undefined;
}
