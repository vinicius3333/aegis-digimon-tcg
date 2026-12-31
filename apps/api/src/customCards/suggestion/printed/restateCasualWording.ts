import { grantableKeywords } from "#api/customCards/suggestion/grantableKeywords";
import { normalizeClauseText } from "#api/customCards/suggestion/normalizeClauseText";
import { fanWordings } from "#api/customCards/suggestion/printed/fanWordings";
import { restateOrder } from "#api/customCards/suggestion/printed/restateOrder";
import { restateSpelling } from "#api/customCards/suggestion/printed/restateSpelling";
import { toGerund } from "#api/customCards/suggestion/printed/toGerund";
import type { WordingRewrite } from "#api/customCards/suggestion/printed/WordingRewrite";

const abilities = [...grantableKeywords, "security attack ?[+-] ?\\d+"].join("|");
const verbs = "delete|suspend|unsuspend|return|trash|place|play|use|give|choose|add";
const start = String.raw`(?:^|[\].:・>] ?|\b(?:then|and|may|,),? )`;
const paid = "delete|suspend|unsuspend|trash|return|place|pay";
const gained = `<|(?:${verbs}|activate|attack|change|draw|gain|have|link|prevent (?=1 of )|reduce|reveal|switch|trigger|de-digivolve)\\b`;
const turnEnd = "turn end|the (?:next )?end of (?:the|this|your(?: opponent's)?) turn";
const afterPlay = String.raw`(?<=(?:\bmay |[\].:・,>] ?|\bthen )play (?!costs?\b)[^.]+\.(?: ?(?:then, ?)?(?:it|that digimon) [^.]+\.)? ?(?:then, ?)?)`;

const cardWords = "red|blue|yellow|green|black|purple|white|digimon|tamers?|options?";

const rewrites: readonly WordingRewrite[] = [
  ...fanWordings,
  [
    new RegExp(
      `(?<=\\b(?:gains?|gets?|give[ns]?)\\b[^.<>]*(?:<[^<>]+>[^.<>]*)*)(?<!<)\\b(${abilities})\\b(?![^<]*>)`,
      "gi",
    ),
    "<$1>",
  ],
  [new RegExp(`(?<=${start}(?:(?:${verbs}) )?)one of (?=your\\b|their\\b)`, "gi"), "1 of "],
  [new RegExp(`(?<=${start}(?:${verbs}) )an opponent's (?=digimon|tamer)`, "gi"), "1 of your opponent's "],
  [new RegExp(`(?<=${start}(?:${verbs}) )an? (?=[^.,]*\\bcards?\\b)`, "gi"), "1 "],
  [/(?<=(?:^|[\].:・>,] ?|\b(?:then|and) ))draw (\d+|a) (?:cards?|more cards?)(?: from your deck)?/gi, readDraw],
  [/\byour opponent discards (\d+ cards?)(?: (?:in|from) their hand)?/gi, "your opponent trashes $1 in their hand"],
  [new RegExp(`(?<=${start})discard (\\d+ cards?)(?: (?:in|from) your hand)?`, "gi"), "trash $1 in your hand"],
  [/\bnone of (your opponent's|their|your) ([^.]+?) can (?=[a-z])/gi, "all of $1 $2 can't "],
  [
    /(?<=\b(?:gets?|gains?|give|can't)\b[^.,:]*) (?:this turn|until (?:the )?end of (?:the |this )?turn)\b/gi,
    " for the turn",
  ],
  [/(?<!\[)\bmain effect\b/gi, "[Main] effect"],
  [/(\[[^\]]+\])( ?\(other than [^()]+\)),? ?(in (?:its|their) names?)\b/gi, "$1 $3$2"],
  [/\bactivate (\d+) effects? below\b/gi, "activate $1 of the effects below"],
  [new RegExp(`\\b(${cardWords}) and/or (?=(?:${cardWords})\\b)`, "gi"), "$1 or "],
  [
    /\bwhen (this digimon|(?:one|any) of your [^,.]+?) digivolves (into [^.:]+?), ?(by [^,.]+, ?)?(?=reduce the )/gi,
    (_text, digimon = "", into = "", cost = "") => `when ${digimon} would digivolve ${into}, ${cost}`,
  ],
  [/\bif (?:one|any) of your (digimon|tamer)s? has (?=(?:an? |the )?\[)/gi, "if you have a $1 with "],
  [
    /\b(if your opponent has (?:an?|\d+ or more) (digimon|tamer)s?, ?(?:then,? ?)?(?:delete|suspend|return) \d+) of them\b/gi,
    "$1 of your opponent's $2",
  ],
  [
    /\bif you have an? (\[[^\]]+\]), ?you may digivolve it into\b/gi,
    "if you have a $1, 1 of your $1 may digivolve into",
  ],
  [
    /\bsearch the top (\d+ cards of your deck) for ([^.]+?),? and add (?:it|them) to (?:your|the) hand\./gi,
    "reveal the top $1. Add $2 among them to the hand.",
  ],
  [/\bplace the top card of your deck (?:on|at the) top of your security stack\b/gi, "<Recovery +1 (Deck)>"],
  [/\bchoose (1 of [^.]+?)\. (?:it|that digimon) (?=gets|gains|can't)/gi, "$1 "],
  [new RegExp(`${start}(?=your security digimon gets?\\b)`, "gi"), "$&all of "],
  [
    /\b(?:the|any|all(?: of the)?) (?:digimon|tamers?) (?:that (?:was |were )?)?(?:this effect (?:dna digivolved|digivolved|played)|(?:dna digivolved|digivolved|played) (?:by|with) this effect),? (gets?|gains?|can't|may)\b/gi,
    (_text, verb = "") => `it ${/^(?:get|gain)$/i.test(verb) ? `${verb}s` : verb}`,
  ],
  [/(?<=\] ?(?:trait|in its (?:name|text|traits))) with (?=(?:an? )?(?:play cost|level|\d+ dp))/gi, " and "],
  [/(?<=\bplay [^.]+\bcosts?(?: reduced by \d+)?)\. ?this effect can't play (?=cards with the same|\[)/gi, " except "],
  [
    /\bwithout meeting its color requirements or paying its (?:memory )?cost\b/gi,
    "without paying the cost, ignoring its color requirements",
  ],
  [
    /\bif you don't have an? (\[[^\]]+\])(?: card)?(?: in play)?, ?you may play one (?=from your )/gi,
    "if you don't have $1, you may play 1 $1 ",
  ],
  [/\bfor free\b/gi, "without paying the cost"],
  [
    new RegExp(
      `\\b(at (?:${turnEnd})), ?delete (?:the|any|all) (?:digimon|tamers?) (?:this effect played|played (?:by|with) this effect)\\b`,
      "gi",
    ),
    "$1, delete the just played Digimon",
  ],
  [
    new RegExp(`${afterPlay}(at (?:${turnEnd})), ?delete (?:it|that (?:digimon|token))\\b`, "gi"),
    "$1, delete the just played Digimon",
  ],
  [
    new RegExp(
      `${afterPlay}(?:it|that (?:digimon|token))(?: ([^.]+?),? and)? (?:is|are) deleted (at (?:${turnEnd}))\\b`,
      "gi",
    ),
    readDoom,
  ],
  [
    new RegExp(`${afterPlay}at the end of your opponent's turn, ?return (?:it|that digimon) (?=to )`, "gi"),
    "at the next end of your opponent's turn, return it ",
  ],
  [/\b(shuffle your security stack), ?and /gi, "$1. "],
  [/\b(trait|your) \1\b/gi, "$1"],
  [/(?<=[.>)] ?)after, ?/gi, "then, "],
  [/\b(?:the|that) dna digivolved digimon (?=may |gains |gets |can't )/gi, "it "],
  [/\brecycle bin\b/gi, "trash"],
  [
    new RegExp(`\\byou may (${paid}) ((?![^.]*\\bopponent)[^.]+)\\. ?if you do, ?(?=[^.]+\\.?$)`, "gi"),
    (_text, verb = "", cost = "") => `by ${toGerund(verb)} ${cost}, `,
  ],
  [
    /(?<=<de-digivolve (\d+)>[^.()]*\.?) ?\((?:trash (?:(?:up to )?\1 (?:stacked )?cards?|the top (?:stacked )?card|an? card from the top)|if it has no digivolution cards)(?:(?!level (?!3\b))[^()])*\)/gi,
    "",
  ],
  [
    /(?<=\breturn [^.()]+)\.? ?(?:\(trash all of (?:the digivolution cards of (?:that|those) digimon|(?:its|their) digivolution cards)\.?\)|trash all of the digivolution cards of (?:that|those) digimon(?=\.|$))/gi,
    "",
  ],
  [
    /(?<=\bplays? [^.]+)\. ?(?:(?:any ?)?\[on play\] ?effects ?(?:on|of) [^.]+? (?:played (?:with|by) this effect|this effect played) (?:don't|can't) (?:activate|be activated)\b|this play doesn't activate \[on play\] ?effects\b)/gi,
    " without [On Play] effects",
  ],
  [
    /(?<=\bdigivolve into [^.]+) for (?:its|the) digivolution cost\. ?when [^.,]+ would digivolve (?:by|with|using) this effect, ?reduce the (?:digivolution )?cost by (\d+)/gi,
    " with the digivolution cost reduced by $1",
  ],
  [
    new RegExp(`\\byou (?:may|can) (${paid}) ([^.,]+?) to ?(?=${gained})(?!hand\\b)`, "gi"),
    (_text, verb = "", cost = "") => `by ${toGerund(verb)} ${cost}, `,
  ],
  [/(?<=\bby [^.]+, )have (this digimon|that digimon|it|1 of your [^.,]+?) (get|gain)(?= )/gi, "$1 $2s"],
  [
    /\byou may (delete|suspend|trash|return) ([^.,]+) to prevent (?:(?:that|the) deletion|(?<=would be deleted, ?you may [^.,]+)it)\b/gi,
    (_text, verb = "", cost = "") => `by ${toGerund(verb)} ${cost}, prevent that deletion`,
  ],
];

export function restateCasualWording(text: string): string {
  return rewrites.reduce(
    (wording, [pattern, restated]) =>
      typeof restated === "string" ? wording.replace(pattern, restated) : wording.replace(pattern, restated),
    restateOrder(restateSpelling(normalizeClauseText(text))),
  );
}

function readDraw(_text: string, count = ""): string {
  return `<Draw ${count.toLowerCase() === "a" ? 1 : count}>`;
}

function readDoom(_text: string, change = "", end = ""): string {
  const doom = `${end}, delete the just played Digimon`;
  const isStated = !change || /\b(?:until|for the turn)\b/i.test(change) || /\byour\b/i.test(end);
  return change ? `it ${change}${isStated ? "" : " for the turn"}. ${doom}` : doom;
}
