import { printedDurations } from "#api/customCards/suggestion/printedDurations";

const owner = "(?:your opponent's |their |your )";
const joined = String.raw`(?:this (?:digimon|tamer)|# (?:of ${owner})?(?:\{cards\}|level #))`;

export const printedPatterns = {
  attackScope: String.raw`(?:(?<player>a player|players|your opponent(?!'))|(?:(?:any|one|#) of )?(?:your opponent's|an opponent's|their) (?<rival>\{cards\}))`,
  duration: `(?:${Object.keys(printedDurations).join("|")})`,
  jointTargets: `(?<first>${joined})(?:,(?<second>${joined}))?(?:,and | and )(?<last>${joined})`,
  looseCards: String.raw`(?:up to )?# (?:differently named )?(?:\{cards\}(?:,? or (?:# )?\{cards\})?|cards?)(?: with different names)?`,
  names: String.raw`\[\*\](?: ?(?:,or|,|/|or) ?\[\*\])*`,
  target: String.raw`(?:this digimon|this tamer|it|they|that digimon|that tamer|(?:# of )?those digimon|# of the played \{cards\}|(?:(?:up to )?#|all)(?: of)? ${owner}?(?:other )?\{cards\}(?: (?:and\/)?or \{cards\})?|${owner}(?:other )?\{cards\}(?! (?:gets|gains)\b))`,
} as const;
