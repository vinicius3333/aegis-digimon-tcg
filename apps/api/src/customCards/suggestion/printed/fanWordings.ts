import type { WordingRewrite } from "#api/customCards/suggestion/printed/WordingRewrite";

const start = String.raw`(?:^|[\].:・>,] ?|\b(?:then|and|may) )`;
const rival = "(?:your opponent's|an opponent's|their)";

export const fanWordings: readonly WordingRewrite[] = [
  [/\bchoose (?:one|1) ?: ?([^.:・]+)\.?$/gi, readListedChoice],
  [
    /\btrash (1|the (?:top|bottom)) digivolution card (?:from|of|under) (?:all|each) of (?=(?:your opponent's|their) digimon\b)/gi,
    (_text, card = "") =>
      `trash the ${card === "1" ? "bottom" : card.slice("the ".length)} digivolution card of all of `,
  ],
  [/(?<=\b(?:in|from) their hand, ?they trash \d+ cards?) from it\b/gi, " from their hand"],
  [
    /(?<=\[when attacking\][^"]*)(?:until the end of (?:the|this|that)|for the|during (?:the|this|that)) attack\b/gi,
    "for this attack",
  ],
  [/\bor an? (\[[^\]]+\]) trait (digimon|tamer)\b(?! cards?\b)/gi, "or a $2 with the $1 trait"],
  [/(?<=\bcan (?:also )?attack [^.,:]*) this turn\b/gi, " for the turn"],
  [/\bto have (1 of your [^.,]+?|this digimon) attack\b(?=\.|$)/gi, "to attack with $1"],
  [/\b(an effect trashes) (?:one|1|any) of (?=[^.,]+? digivolution cards,)/gi, "$1 "],
  [
    new RegExp(`(?<=${start})bounce ([^.,]+?)(?: to (?:the|its owner's|their owners?'?s?'?) hands?)?(?=[.,]|$)`, "gi"),
    "return $1 to the hand",
  ],
  [/\bloses? (\d+) dp\b/gi, "gets -$1 DP"],
  [
    /\buntil (?:your next turn (?:starts|begins)|the (?:start|beginning) of your next turn)\b/gi,
    "until the end of your opponent's turn",
  ],
  [
    /(?<=\bplay [^.]+)\. ?(?:that|the played) (?:digimon|tamer)'s \[on play\] ?effects? (?:don't|won't|can't) activate\b/gi,
    " without [On Play] effects",
  ],
  [/\bif this (?:card|digimon|tamer) (?:was|is) played by (an effect|effects)\b/gi, "if played by $1"],
  [/\bif it(?: isn't|'s not| is not) your turn\b/gi, "if it's your opponent's turn"],
  [
    new RegExp(
      `\\b${rival} effects can't delete ((?:all of |1 of )?)(your [^.,]+?|this digimon)(?= until| for the turn|[.,]|$)`,
      "gi",
    ),
    (_text, count = "", cards = "") =>
      `${count === "" && /^your /i.test(cards) ? "all of " : count}${cards} can't be deleted by your opponent's effects`,
  ],
  [
    /\bwhen (?:a card is|cards are|1 or more cards are) added to your hand by (?:an effect|effects)\b/gi,
    "when an effect adds cards to your hand",
  ],
  [
    /\b(when(?:ever)?) (?:(?:a|1|any) card (?:is|gets) linked|you link (?:a|1|any) card) to ([^.,:]+?)(?=,)/gi,
    "$1 $2 gets linked",
  ],
  [/\bredirect (?:the|that) attack to\b/gi, "change the attack target to"],
  [
    /\b(suspend(?:ing)? (this digimon)(?:,| to|\. if you do,) (?:you may )?change the attack target to) it\b/gi,
    "$1 $2",
  ],
  [/\byour own effects\b/gi, "your effects"],
  [
    /\b(ha(?:s|ve)) more memory than (\d+)\b/gi,
    (_text, verb = "", count = "") => `${verb} ${Number(count) + 1} or more memory`,
  ],
  [
    /\bmore than (\d+) (?=memory|(?:security )?cards?|digimon|tamers?)\b/gi,
    (_text, count = "") => `${Number(count) + 1} or more `,
  ],
  [
    /\b(?:fewer|less) than ([2-9]|[1-9]\d+) (?=memory|(?:security )?cards|digimon|tamers)\b/gi,
    (_text, count = "") => `${Number(count) - 1} or fewer `,
  ],
  [/\blook at (?=your security stack(?:\.|,? and) ?(?:you may )?(?:add|play) [^.]+\bamong them\b)/gi, "search "],
];

function readListedChoice(_text: string, listed = ""): string {
  const options = listed.split(/[,;]? or |[,;] /);
  return `activate 1 of the effects below.${options.map((option) => `・${option.trim()}`).join(".")}`;
}
