import type { Keyword } from "@aegis/shared/effects/ir/keywords";
import { formatKeyword } from "@/game/keywordDisplay";

type Params = { keyword: Keyword; numbers: Readonly<Record<string, number>> };

export function getPerkKeywordLabel({ keyword, numbers }: Params): string {
  const name = formatKeyword(keyword);
  switch (keyword) {
    case "SecurityAttack":
      return `${name} +${numbers.checks}`;
    case "Recovery":
      return `${name} +${numbers.cards}`;
    case "DeDigivolve":
      return `${name} ${numbers.levels}`;
    default:
      return name;
  }
}
