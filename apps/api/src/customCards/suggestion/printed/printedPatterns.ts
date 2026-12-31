import { printedDurations } from "#api/customCards/suggestion/printedDurations";

const owner = "(?:your opponent's |their |your )";

export const printedPatterns = {
  duration: `(?:${Object.keys(printedDurations).join("|")})`,
  names: String.raw`\[\*\](?: ?(?:,or|,|/|or) ?\[\*\])*`,
  target: String.raw`(?:this digimon|this tamer|it|that digimon|that tamer|(?:(?:up to )?#|all)(?: of)? ${owner}?\{cards\}|${owner}\{cards\}(?! (?:gets|gains)\b))`,
} as const;
