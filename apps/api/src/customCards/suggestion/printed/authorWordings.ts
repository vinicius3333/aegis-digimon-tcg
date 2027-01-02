import type { WordingRewrite } from "#api/customCards/suggestion/printed/WordingRewrite";

const traits = String.raw`\[[^[\]]{1,60}\](?:(?:, ?| ?or )\[[^[\]]{1,60}\]){0,5}`;

export const authorWordings: readonly WordingRewrite[] = [
  [/\bdgimon\b/gi, "Digimon"],
  [/\bwth\b/gi, "with"],
  [
    /(?<=\bchooses? \d+ of [^.]{1,80}\. ?(?:then, ?)?[^.]{0,80})\bthe rest of (your opponent's|their) (?=digimon\b)/gi,
    "all of $1 other ",
  ],
  [/\bthe rest (?=the (?:bottom|top) of\b)/gi, "the rest to "],
  [
    /(?<=, ?)(cards from under your tamers) can also be placed for (?:its|their) digixros\b/gi,
    "you may place $1 as digivolution cards for a DigiXros",
  ],
  [
    new RegExp(
      `\\b(while you have an? )(${traits}) trait (digimon|tamer)(?: in play)?(?=, ?you may ignore this card's color requirements\\b)`,
      "gi",
    ),
    "$1$3 with the $2 trait",
  ],
  [/\b(while you have no other digimon) in the battle area\b/gi, "$1"],
  [/^this (?:digimon|tamer) (?:gains?|gets) ([<＜]link \+\d+[>＞])(?=\.?$)/gi, "$1"],
  [/\b(this (?:digimon|tamer)'s|its) linked cards\b/gi, "$1 link cards"],
  [/\bone of (?:his|her|its) link cards\b/gi, "1 of its link cards"],
  [/,? ?\breducing (?:the|its) (?:play |use )?cost by (?=\d)/gi, " with the cost reduced by "],
  [/\bwith its (?:play |use )?cost reduced by\b/gi, "with the cost reduced by"],
  [/\bplayed by any effect\b/gi, "played by effects"],
  [/\byour top deck card\b/gi, "the top card of your deck"],
  [/\b(link this card to 1 of your (?:other )?digimon) (?:in the battle area|on the field)\b/gi, "$1"],
  [
    /\bplace this card face[- ]?up on (?:the )?(top|bottom) of your security(?: stack)?\b/gi,
    "place this card face up as the $1 security card",
  ],
  [/\bfor each card face[- ]?up in your security(?: stack)?\b/gi, "for each of your face-up security cards"],
  [new RegExp(`\\bwith the (${traits}) (?=(?:in|from) your (?:hand|trash)\\b)`, "gi"), "with the $1 trait "],
  [new RegExp(`(?<=\\] ?)this (${traits}) trait digimon (?=gains?\\b)`, "gi"), "this Digimon with the $1 trait "],
  [/\byou may trash ([^.,]{1,80}?) to prevent it from leaving\b(?! play)/gi, "by trashing $1, it doesn't leave"],
  [/\byou may trash ([^.,]{1,80}? from your hand) to (?=<draw)/gi, "by trashing $1, "],
  [/\bwith as much dp as this digimon or less\b/gi, "with as much or less DP as this Digimon"],
  [/\bgive to (1 of your (?:opponent'?s )?digimon) ?([+-]) ?(\d{4,5}) dp\b/gi, "$1 gets $2$3 DP"],
  [/\b(play|use) one (?=\[)/gi, "$1 1 "],
  [
    /(?<=\bare placed in this digimon's digivolution cards, ?(?:you may )?)activate 1 of its (?=\[)/gi,
    "activate 1 of this Digimon's ",
  ],
];
