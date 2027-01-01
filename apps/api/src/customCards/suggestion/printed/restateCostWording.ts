import type { WordingRewrite } from "#api/customCards/suggestion/printed/WordingRewrite";

const named = String.raw`\[[^[\]]{1,60}\]`;
const colors = "red|blue|yellow|green|black|purple|white";
const names = `${named}(?:(?: ?/ ?|, ?(?:or ?)?| ?or ?)${named})*`;
const suchCard = new RegExp(`\\b(your )?such (?=(?:digimon|tamers?|cards?)\\b)|\\bwith such trait\\b`, "gi");
const statedLook = new RegExp(
  `(${names} ?(?:text|trait))(?= ?(?:digimon|tamers?|cards?)\\b)|\\bwith the ?(${names} ?trait)\\b`,
  "gi",
);
const severalLooks = /\breveal\b|\b(?:digimon|tamers?|cards?) or [^.,]{0,60}\b(?:digimon|tamers?|cards?)\b/i;

const rewrites: readonly WordingRewrite[] = [
  [/\b([a-z]{1,20} [a-z]{1,20}) \1\b/gi, "$1"],
  [/\byour the\b/gi, "your"],
  [/\bit's (?=(?:digivolution|link|stacked|bottom|top) cards?\b)/gi, "its "],
  [/\btrait(?=(?:and|or|digimon|tamers?|cards?)\b)/gi, "trait "],
  [new RegExp(`\\b(digimon|tamers?) (with the ?${named} ?trait) \\1\\b`, "gi"), "$1 $2"],
  [new RegExp(`\\b(\\d+ ?${names} ?trait)(?= from\\b)`, "gi"), "$1 card"],
  [/\blevel(?=\d)/gi, "level "],
  [/\b(by attacking with this digimon\b[^.]{1,160}?) ?for the attack(?= ?(?:[.,]|$))/gi, "$1 for this attack"],
  [/\bfrom your hand and(?:\/or)? trash\b/gi, "from your hand or trash"],
  [
    new RegExp(
      `\\b(up to \\d+ (?:level \\d+ )?(?:${colors})) and (?=(?:${colors}) (?:level \\d+ )?(?:digimon |option )?cards\\b)`,
      "gi",
    ),
    "$1 or ",
  ],
  [/\bif ([^.,]{1,100}), ?if it's (your|your opponent's) turn,/gi, "if it's $2 turn and $1,"],
  [
    new RegExp(`\\bwhen (a card with ?(?:the ?)?${names}[^.,]{0,20}) is trashed by this effect,`, "gi"),
    "if this effect trashed $1,",
  ],
  [
    new RegExp(`\\bif (one of your digimon with ?(?:the ?)?${names}[^.,]{0,20}) was deleted by this effect,`, "gi"),
    "if this effect deleted $1,",
  ],
  [/\bface (down|up) (?=(?:security|digivolution) cards?\b)/gi, "face-$1 "],
  [/\b(digivolve\b[^.]{1,200}) by paying (?:its|the) digivolution cost\b/gi, "$1 for its digivolution cost"],
  [
    new RegExp(
      `\\b(into an? [^.,]{0,60}?cards?) ((?:in|from) (?:your|the) (?:hand|trash)) (with ?${names} ?in (?:its|their) (?:names?|traits?|texts?))`,
      "gi",
    ),
    "$1 $3 $2",
  ],
  [/\b(would leave the battle area(?: other than in battle)?) (?=by [a-z]+ing this (?:digimon|tamer),)/gi, "$1,"],
  [
    /\bby revealing ([^.,]{1,160}?) (?:in|from) your hand and placing (?:all (?:of )?the revealed cards|them|it|that card) (?:at|on) the (top|bottom) of your deck\b/gi,
    "by returning $1 from your hand to the $2 of your deck",
  ],
  [
    /\bby (deleting|suspending) this digimon (?:that has|with) ((?:an? digivolution card|\d+ or more cards) [^.,]{1,160})(?=,)/gi,
    "if this digimon has $2, by $1 this digimon",
  ],
  [
    new RegExp(`\\bby attacking with this digimon (?:that has|with) ?((?:the ?)?${names}[^.,]{0,40})(?=,)`, "gi"),
    "if this digimon has $1, by attacking with this digimon",
  ],
  [
    /\bfrom your (hand or trash|hand|trash) and without paying (?:the|its) cost, ?(?=you may play [^.,]+ from your \1 without paying the cost\b)/gi,
    "",
  ],
  [
    /(?<=[.,] ?)from your (hand or trash|hand|trash) and without paying (?:the|its) cost, ?you may play ([^.,]{1,200})/gi,
    "you may play $2 from your $1 without paying the cost",
  ],
  [
    /\b(this digimon\b[^.]{1,80}\bby (?:returning|trashing) [^.,]{1,60}) its (?=(?:level \d+ )?digivolution cards)/gi,
    "$1 this digimon's ",
  ],
  [
    new RegExp(
      `\\bif your opponent's hand has (\\d+ or more cards), ?by returning cards without looking(?= to the bottom)`,
      "gi",
    ),
    "if your opponent's hand has $1, by returning cards from your opponent's hand without looking",
  ],
  [/(?<=\b(?:as|than|to) )the (card|digimon) this effect (deleted|placed|returned|suspended|trashed)\b/gi, "the $2 $1"],
  [
    /\byou may ((?:change|switch) the (?:attack target|target of (?:the |that )?attack) to) this suspended digimon\b/gi,
    "if this digimon is suspended, you may $1 this digimon",
  ],
  [
    new RegExp(
      `\\b(by [^.,]{1,80}, ?)?(you may (?:change|switch) the (?:attack target|target of (?:the |that )?attack) to this digimon) with ?((?:the ?)?${names} ?(?:trait|in its (?:name|text|traits)))`,
      "gi",
    ),
    (_text, cost = "", change = "", look = "") => `if this digimon has ${look}, ${cost}${change}`,
  ],
  [
    /\b(?:one|1) of (this digimon's|its) (level \d+(?: or (?:lower|higher))?) digivolution cards\b/gi,
    "1 $2 card from $1 digivolution cards",
  ],
  [
    /\byou may play ([^.,]{1,100}?) without paying (?:its|the) (?:memory )?cost to (?=(?:delete|return|suspend|trash) )/gi,
    "by playing $1 without paying the cost, ",
  ],
  [
    /\b(placing [^.,]{1,200}?) at the bottom of ((?:\d+ of )?your (?![^.,]{0,120}\bdigivolution cards)[^.,]{0,60}digimon\b)/gi,
    "$1 as the bottom digivolution card of $2",
  ],
  [
    new RegExp(
      `\\b(this digimon|it) has an? digivolution card (with ?(?:the ?)?${names} ?(?:in (?:its (?:name|text|traits)|one of its traits)|trait))`,
      "gi",
    ),
    "$1 has a card $2 in its digivolution cards",
  ],
  [
    /\bby returning (up to \d+ [^.,]{1,100} from your hand to the (?:top|bottom) of your deck(?: in any order)?), ?([^.]{1,100}) ?for each card (?:placed|returned)\b/gi,
    "you may return $1. $2 for each card returned by this effect",
  ],
];

export function restateCostWording(text: string): string {
  const restated = rewrites.reduce(
    (wording, [pattern, rewrite]) =>
      typeof rewrite === "string" ? wording.replace(pattern, rewrite) : wording.replace(pattern, rewrite),
    text,
  );
  return restated.replace(suchCard, (such, owner: string | undefined, start: number) => {
    const stated = restated.slice(0, start);
    const looks = new Set([...stated.matchAll(statedLook)].map(([, look, trait]) => look ?? trait ?? ""));
    const [look, ...others] = looks;
    if (!look || others.length > 0 || severalLooks.test(stated)) {
      return such;
    }
    return such.toLowerCase().startsWith("with") ? `with the ${look}` : `${owner ?? ""}${look} `;
  });
}
