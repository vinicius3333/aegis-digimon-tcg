import { bracketPlainName } from "#api/customCards/suggestion/printed/bracketPlainName";
import { restateCountedChoice } from "#api/customCards/suggestion/printed/restateCountedChoice";
import { restateSuchCards } from "#api/customCards/suggestion/printed/restateSuchCards";
import type { WordingRewrite } from "#api/customCards/suggestion/printed/WordingRewrite";

const named = String.raw`(?:the ?)?\[[^\]]+\](?:(?:, ?| ?or ?|\/)\[[^\]]+\]){0,5} ?(?:trait|in (?:its|their) (?:names?|traits?|texts?))`;

export const playWordings: readonly WordingRewrite[] = [
  [/\bwith ([a-z][a-z' -]{1,40}) in (its|their) (names?|forms?|traits?)\b/gi, bracketPlainName],
  [/(?<=\b\d+ dp or (?:less|lower)) below\b/gi, ""],
  [/\ban use (?=option card\b)/gi, "an "],
  [
    /\bdna digivolve this digimon and (?:one|1) of your (other [^.,]{1,80}?) may dna digivolve into\b/gi,
    "DNA digivolve this Digimon and 1 of your $1 into",
  ],
  [/(?<=\bdna digivolve this digimon and )one (?=of your )/gi, "1 "],
  [
    /(?<=[.>] ?)((?:until|for) [^.,]{3,60}), ?(the (?:digimon|tamer) this effect (?:dna digivolved|digivolved|played) [^.]{3,160})(?=\.|$)/gi,
    (_text, duration = "", change = "") => `${change} ${duration.charAt(0).toLowerCase()}${duration.slice(1)}`,
  ],
  [
    /\bfrom the digivolution cards of this digimon with ?([^.,]{2,80}?) ?in its digivolution cards, ?(you may play [^.,]{3,120}?) (without paying the cost|with the (?:play )?cost reduced by \d+)\b/gi,
    "if this Digimon has $1 in its digivolution cards, $2 from this Digimon's digivolution cards $3",
  ],
  [
    /\bif there are (\d+) or more ((?:total )?(?:digimon|tamers)), ?([^.]{3,160})\. ?if there are (\d+) or fewer, ?([^.]{3,160})(?=\.|$)/gi,
    restateCountedChoice,
  ],
  [
    new RegExp(
      `\\bwith (different (?:names|colors|levels)) and ?(?:with ?)?(${named}(?: and an? (?:play|use) cost of \\d+ or (?:less|lower))?)(?= from )`,
      "gi",
    ),
    "with $2 with $1",
  ],
  [
    new RegExp(
      `\\b(digimon card) ((?:in|from) (?:your|the) (?:hand or trash|trash or hand|hand|trash)) (with matching colors) and ?(${named})`,
      "gi",
    ),
    "$1 with $4 $3 $2",
  ],
  [
    /\bdelete (your opponent's [^.,]{3,60}?) with a total play cost of (\d+)(?=\. ?for every ?[^.]{3,120}, ?increase the maximum play cost)/gi,
    "delete up to $2 play cost's total worth of $1",
  ],
  [
    /(?<=\binto an? [^.,]{0,60}\bcard )with the ?(\[[^\]]+\]) ?trait and ?(\[[^\]]+\]) ?(?=(?:in|from) (?:the|your) (?:hand|trash)\b)/gi,
    "with the $1 trait and the $2 trait ",
  ],
  [/\bif during an attack (?=until )/gi, "if during an attack, "],
  [
    /\bif (the [^.,]{3,40} in this digimon's digivolution cards) have (\d+ or more colors among them, ?[^.]{3,160}\. ?if )they have (?=\d+ or more colors)/gi,
    "if $1 have $2$1 have ",
  ],
  [/(?<=\] ?in (?:one|any) of (?:its|their) traits) with (?=(?:an? )?(?:play cost|level|\d+ dp))/gi, " and "],
  [/\b(this play doesn't activate) ?(\[on play\]) ?(?=effects\b)/gi, "$1 $2 "],
  [/,\. ?(?=<)/g, ", "],
  [/(<draw \d+>)\.? ?(?=when [^.]{3,120},)/gi, "$1. "],
  [/(?<=\bgains? ?)" ?\[when digivolving\] ?<blitz> ?"/gi, "<Blitz>"],
  [/^[^]*\bsuch digimon\b[^]*$/gi, restateSuchCards],
];
