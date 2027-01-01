import { printedDurations } from "#api/customCards/suggestion/printedDurations";

const owner = "(?:your opponent's |their |your )";
const joined = String.raw`(?:this (?:digimon|tamer)|# (?:of ${owner})?(?:\{cards\}|level #))`;
const holding = String.raw`(?: with(?:out| no)? (?:an? )?\{cards\} in (?:its|their) digivolution cards)?`;

export const printedPatterns = {
  attackScope: String.raw`(?:(?<player>a player|players|your opponent(?!'))|(?:(?:any|one|#) of )?(?:your opponent's|an opponent's|their) (?<rival>\{cards\}))`,
  duration: `(?:${Object.keys(printedDurations).join("|")})`,
  jointTargets: `(?<first>${joined})(?:,(?<second>${joined}))?(?:,and | and )(?<last>${joined})`,
  looseCards: String.raw`(?:up to )?# (?:differently named )?(?:\{cards\}(?:,? or (?:# )?\{cards\})?|cards?)(?: with different names)?`,
  names: String.raw`\[\*\](?: ?(?:,or|,|/|or) ?\[\*\])*`,
  target: String.raw`(?:this digimon(?: with face-down digivolution cards)?|this tamer|it|they|that digimon|that tamer|(?:(?:#|any|one) of )?those digimon|# of the played \{cards\}|(?:(?:up to )?#|all) of (?:your opponent's |your )(?:other )?tokens?(?: (?:and|or) \{cards\})?|(?:(?:up to )?#|all)(?: of)? ${owner}?(?:other )?\{cards\}(?: (?:and\/)?or \{cards\})?${holding}|${owner}(?:other )?\{cards\}(?! (?:gets|gains)\b))`,
} as const;
