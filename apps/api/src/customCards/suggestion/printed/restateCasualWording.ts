import { grantableKeywords } from "#api/customCards/suggestion/grantableKeywords";
import { normalizeClauseText } from "#api/customCards/suggestion/normalizeClauseText";

type Rewrite = readonly [pattern: RegExp, wording: string | ((...groups: string[]) => string)];

const abilities = [...grantableKeywords, "security attack ?[+-] ?\\d+"].join("|");
const verbs = "delete|suspend|unsuspend|return|trash|place|play|use|give|choose|add";
const start = String.raw`(?:^|[\].:・>] ?|\b(?:then|and|may|,),? )`;
const paid = "delete|suspend|unsuspend|trash|return|place|pay";

const rewrites: readonly Rewrite[] = [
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
  [
    /\bsearch the top (\d+ cards of your deck) for ([^.]+?),? and add (?:it|them) to (?:your|the) hand\./gi,
    "reveal the top $1. Add $2 among them to the hand.",
  ],
  [/\bplace the top card of your deck (?:on|at the) top of your security stack\b/gi, "<Recovery +1 (Deck)>"],
  [/\bchoose (1 of [^.]+?)\. (?:it|that digimon) (?=gets|gains|can't)/gi, "$1 "],
  [new RegExp(`${start}(?=your security digimon gets?\\b)`, "gi"), "$&all of "],
  [
    /\bthe digimon (?:that was )?(?:this effect played|played (?:by|with) this effect) (?=gets|gains|can't|may)/gi,
    "it ",
  ],
  [
    new RegExp(`\\byou may (${paid}) ([^.]+)\\. if you do, (?=[^.]+\\.?$)`, "gi"),
    (_text, verb = "", cost = "") => `by ${toGerund(verb)} ${cost}, `,
  ],
  [
    /\byou may (delete|suspend|trash|return) ([^.,]+) to prevent (that|the) deletion\b/gi,
    (_text, verb = "", cost = "") => `by ${toGerund(verb)} ${cost}, prevent that deletion`,
  ],
];

export function restateCasualWording(text: string): string {
  return rewrites.reduce(
    (wording, [pattern, restated]) =>
      typeof restated === "string" ? wording.replace(pattern, restated) : wording.replace(pattern, restated),
    normalizeClauseText(text),
  );
}

function readDraw(_text: string, count = ""): string {
  return `<Draw ${count.toLowerCase() === "a" ? 1 : count}>`;
}

function toGerund(verb: string): string {
  const lower = verb.toLowerCase();
  return `${lower.endsWith("e") ? lower.slice(0, -1) : lower}ing`;
}
