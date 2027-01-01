import { customCardLimits } from "@aegis/shared/customCards/customCardLimits";
import type { CustomSetCard } from "@aegis/shared/customCards/CustomSetContracts";

type Params = { name: string; cards: readonly Pick<CustomSetCard, "facts">[] };

export function getCopyName({ name, cards }: Params): string {
  const names = new Set(cards.map(({ facts }) => facts.name));
  for (let copy = 2; ; copy += 1) {
    const suffix = ` ${copy}`;
    const candidate = name.slice(0, customCardLimits.cardNameMaxLength - suffix.length) + suffix;
    if (!names.has(candidate)) {
      return candidate;
    }
  }
}
