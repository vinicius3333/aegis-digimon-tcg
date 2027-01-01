import { KEYWORDS, type Keyword } from "@aegis/shared/effects/ir/keywords";

const keywords = new Map<string, Keyword>(KEYWORDS.map((keyword) => [foldKeyword(keyword), keyword]));

export function findKeyword(printed = ""): Keyword | undefined {
  return keywords.get(foldKeyword(printed));
}

function foldKeyword(keyword: string): string {
  return keyword.replace(/[ -]/g, "").toLowerCase();
}
