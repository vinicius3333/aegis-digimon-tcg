import { clauseStart } from "#api/customCards/suggestion/printed/clauseStart";
import { toGerund } from "#api/customCards/suggestion/printed/toGerund";

type Rewrite = readonly [pattern: RegExp, wording: string | ((...groups: string[]) => string)];

const paid = "delete|place|return|reveal|suspend|trash|unsuspend";
const counted = String.raw`\d|an?\b|all\b|this\b|the\b|up to\b|any\b|your\b|\[`;
const digits: Readonly<Record<string, string>> = { two: "2", three: "3", four: "4", five: "5" };

const rewrites: readonly Rewrite[] = [
  [/\b(your|the|a|of|to|top|this|trait) \1\b/gi, "$1"],
  [/\b(if your opponent has no unsuspended digimon) (?=this digimon\b)/gi, "$1, "],
  [/\bopp(?:onents'?|s|'s)(?= )/gi, "opponent's"],
  [/\bcannot\b/gi, "can't"],
  [/\b(cards? of 1) if (?=(?:your opponent's|their|your) (?:digimon|tamers?)\b)/gi, "$1 of "],
  [/\balevel\b/gi, "a level"],
  [/\bthat shares? (?:a|the same) name with\b/gi, "with the same name as"],
  [/\byour the (?=opponent's\b)/gi, "your "],
  [/(?<=\b(?:from|in|of) )both players (?=(?:decks?|hands?|security|trash(?:es)?)\b)/gi, "both players' "],
  [/(?<=\bin (?:this|that) (?:digimon|tamer)'s digivolution card)(?=[.,])/gi, "s"],
  [/\bmay (un)?suspended (?=(?:this|that|all|\d)\b)/gi, (_text, prefix = "") => `may ${prefix}suspend `],
  [/(?<=\b(?:digimon|tamers?) with \d{4,5}) (?=or (?:less|lower|more|higher)\b(?! dp))/gi, " DP "],
  [/<recovery ?(\+\d+) ?>/gi, "<Recovery $1 (Deck)>"],
  [/\bdecreasing your memory by (\d+)/gi, "paying $1 memory"],
  [/\bto activate ?(?=<)/gi, "to "],
  [/\bneither player's ([^.,:]{1,60}?) can (?=[a-z])/gi, "all $1 can't "],
  [/\ball (?:of )?(?:your?|both your) and your opponent's (?=(?:digimon|tamers?)\b)/gi, "all "],
  [
    /(?<!\[)\ball ((?:of )?your )?(?!other\b)([^.,:"]{1,80}?) (?:except(?: for)?|excluding|but|other than) this (?:one|digimon|tamer)\b(?! (?:and|or)\b)/gi,
    (_text, owner = "", cards = "") => `all ${owner}other ${cards}`,
  ],
  [/\bdigimons\b/gi, "Digimon"],
  [new RegExp(`\\b(${paid}|add|gain|play)(?=\\d+ )`, "gi"), "$1 "],
  [/\bgain \+(?=\d+ memory\b)/gi, "gain "],
  [/\b(\d+) ((?:security )?cards?|digimon|tamers?) or (fewer|less|more)\b/gi, "$1 or $3 $2"],
  [/(?<=\btrait)(?=among\b)/gi, " "],
  [/\badd this card (?=(?:its owner's|your) hand\b)/gi, "add this card to "],
  [/(?<=\]) ?and\/or ?(?=\[)/gi, " or "],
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
  [/(?<=\bdigimon)\. ?(?=with an? (?:play cost|level) of \d)/gi, " "],
  [/\bpayings (?=(?:the|its)\b)/gi, "paying "],
  [/^([^"]*[.>])"$/, "$1"],
  [/(?<=[.>] ?)when (?=dna digivolving, ?)/gi, "if "],
  [/\bthey must (?=trash\b)/gi, "they "],
  [
    /\bmill (?:the top )?(\d+)(?: cards?)?(?: (?:from|of) (?:the top of )?your deck)?(?= ?(?:[.,]|$))/gi,
    "trash the top $1 cards of your deck",
  ],
  [/\byour opponent mills (\d+)(?: cards?)?(?= ?(?:[.,]|$))/gi, "trash the top $1 cards of your opponent's deck"],
  [
    /\bplace (?=[^.,]{1,120} from (?:your|your opponent's|their) (?:trash|hand) (?:at|on) the (?:top|bottom) of (?:your|the|their) deck\b)([^.,]{1,120}? from (?:your|your opponent's|their) (?:trash|hand)) (?:at|on) /gi,
    "return $1 to ",
  ],
  [/\byour opponent (?:trashes|discards) their (?:entire |whole )?hand\b/gi, "trash your opponent's hand"],
  [
    /(?<=\blook at the top card of your deck)(?:,? and|\.|,) ?you may (?:place|return|put) it (?:at|on|to) the bottom of (?:your|the) deck\b/gi,
    ". Return it to the top or bottom of the deck",
  ],
  [/\bwhen 1 of (?=(?:your|their)\b[^.,:]{1,100}\b(?:is|attacks|becomes|digivolves|leaves|would)\b)/gi, "when one of "],
  [/\bthan thenumber\b/gi, "than the number"],
  [
    /\b(\d+ (?:digimon|tamer|option) card) and (\d+ (?:digimon|tamer|option) card) ?[―—–-]? ?both with ?(\[[^\]]{1,60}\]) ?in their (traits|names?) ?[―—–-]?(?= ?among\b)/gi,
    "$1 with $3 in its $4 and $2 with $3 in its $4",
  ],
  [
    /\b(?:other than against security digimon, ?)?compare the number of digivolution cards instead of dp in this digimon's battles\b/gi,
    "this digimon gains <Iceclad>",
  ],
  [/\bif its (?=(?:your|not|their|an?)\b)/gi, "if it's "],
  [/\b(?:(?:when|once) you do|if you did), ?/gi, "if you do, "],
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
  [
    /(?<=\bamong them\b[^.]{0,120}\. ?)(if (?:you (?:do|did|added[^.,]{0,40})|[^.,]{1,60} by this effect), ?(?:(?!\b(?:deck|trash(?:ed)?)\b)[^.]){1,200}\. ?)((?:place|return|trash) the (?:rest|remaining)\b[^.]{0,80})/gi,
    "$2. $1",
  ],
];

export function restateSpelling(text: string): string {
  return rewrites.reduce(
    (wording, [pattern, restated]) =>
      typeof restated === "string" ? wording.replace(pattern, restated) : wording.replace(pattern, restated),
    text,
  );
}
