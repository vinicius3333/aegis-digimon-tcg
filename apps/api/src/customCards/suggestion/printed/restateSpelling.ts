import { clauseStart } from "#api/customCards/suggestion/printed/clauseStart";
import { toGerund } from "#api/customCards/suggestion/printed/toGerund";

type Rewrite = readonly [pattern: RegExp, wording: string | ((...groups: string[]) => string)];

const paid = "delete|place|return|reveal|suspend|trash|unsuspend";
const counted = String.raw`\d|an?\b|all\b|this\b|the\b|up to\b|any\b|your\b|\[`;
const digits: Readonly<Record<string, string>> = { two: "2", three: "3", four: "4", five: "5" };

const rewrites: readonly Rewrite[] = [
  [/\b(your|the|a|of|to|top|this|trait) \1\b/gi, "$1"],
  [/\bopp(?:onents'?|s|'s)(?= )/gi, "opponent's"],
  [/\bdigimons\b/gi, "Digimon"],
  [/\bdestroy(s|ed|ing)?\b/gi, (_text, ending = "") => (ending === "ing" ? "deleting" : `delete${ending.slice(-1)}`)],
  [/\bput(s|ting)?\b/gi, (_text, ending = "") => (ending === "ting" ? "placing" : `place${ending}`)],
  [/\bsend (?=[^.,]{1,120} to the (?:bottom|top) of\b)/gi, "return "],
  [/\bfor free\b/gi, "without paying the cost"],
  [/\bloses? (?=\d+ dp\b)/gi, "gets -"],
  [/\bgains? \+?(?=\d+ dp\b)/gi, "gets +"],
  [/\b(if|while) you control\b/gi, "$1 you have"],
  [/\b(if|while) your opponent controls\b/gi, "$1 your opponent has"],
  [/\b(each [^.,]{1,80}) you control\b/gi, "$1 you have in play"],
  [/\b(cards? (?:of|from) (?:your opponent's|your|their) security)(?= ?(?:[.,]|$))/gi, "$1 stack"],
  [
    /\b(two|three|four|five)(?= (?:or (?:more|fewer|less) )?(?:of (?:your|their)|cards?|digimon|tamers?|options?|memory|colors)\b)/gi,
    (_text, word = "") => digits[word.toLowerCase()] ?? word,
  ],
  [new RegExp(`${clauseStart}recover (\\d+)(?: cards?)?(?= ?(?:[.,]|$))`, "gi"), "$1<Recovery +$2 (Deck)>"],
  [new RegExp(`${clauseStart}(de-digivolve \\d+)(?! ?of\\b)(?=\\b)`, "gi"), "$1<$2>"],
  [/<([a-z][a-z -]{0,30}[a-z]) ?(?=[+-]?\d+ ?[>(])/gi, "<$1 "],
  [/, ?\. ?(?=[<a-z])/gi, ", "],
  [/(?<=\b(?:digimon|tamers?))\. ?(?=with \d+ dp\b)/gi, " "],
  [/\bif its (?=(?:your|not|their|an?)\b)/gi, "if it's "],
  [/\b(?:when|once) you do, ?/gi, "if you do, "],
  [/\bany (?=your\b)/gi, "any of "],
  [/(?<=(?:^|[.\]・]) ?)after, ?/gi, "then, "],
  [/(?<=^\[security\] ?)play this (?:digimon|tamer)\b/gi, "play this card"],
  [new RegExp(`\\bby (${paid}) (?=${counted})`, "gi"), (_text, verb = "") => `by ${toGerund(verb)} `],
  [/\byour ((?:\[[^\]]{1,60}\]|[^.,:<>・[\]]){1,80}?) all (?=(?:gets?|gains?|are|can|can't)\b)/gi, "all of your $1 "],
  [
    new RegExp(
      `${clauseStart}((?:un)?suspend [^.,:・]{1,120}?),? and (?=(?:it|that digimon) (?:can't|doesn't|gains?|gets?)\\b)`,
      "gi",
    ),
    "$1$2. ",
  ],
  [
    /(?<=\b(?:reveal|look at) the top \d+ cards of your deck\b[^."]{0,80}[.,]? ?[^."]{0,80}\b(?:add|place|play|trash) (?:up to )?\d+) of (?:them|those cards)\b/gi,
    " card among them",
  ],
  [
    /\b((?:reveal|look at) the top \d+ cards of your deck)(?:,? (?:and |then )?|\. ?)(add [^.]{1,160}?) ?(?:(?:from )?among them )?to (?:your|the) hand\b/gi,
    "$1. $2 among them to the hand",
  ],
  [
    /(?<=\bamong them(?: to the hand)?)(?:,? (?:and )?then |,? and |, ?)(?=(?:place|return) the (?:rest|remaining)\b)/gi,
    ". ",
  ],
];

export function restateSpelling(text: string): string {
  return rewrites.reduce(
    (wording, [pattern, restated]) =>
      typeof restated === "string" ? wording.replace(pattern, restated) : wording.replace(pattern, restated),
    text,
  );
}
