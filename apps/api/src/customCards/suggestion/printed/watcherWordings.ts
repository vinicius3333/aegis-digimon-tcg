import type { WordingRewrite } from "#api/customCards/suggestion/printed/WordingRewrite";

const names = String.raw`\[[^\]]+\](?:(?:, ?(?:or ?)?| ?or ?|\/)\[[^\]]+\])*`;
const ownStack = "in (?:this digimon's|its) digivolution cards";
const rival = "(?:your opponent's|their)";
const lasting = "until [^.,]+|for the turn";

export const watcherWordings: readonly WordingRewrite[] = [
  [
    new RegExp(
      `\\b(${lasting}), ?(give \\d+ of [^.,<]+<[^<>]+>), ?and (for (?:each|every) [^.,]+), ?([+-]\\d+ dp)(?=\\.|$)`,
      "gi",
    ),
    "$1, $2. $3, it gets $4 $1",
  ],
  [
    /\bfrom (this digimon's digivolution cards|your (?:hand|trash)), ?(return \d+[^.,]+?) (to the hand) and (place \d+[^.,]+?) ?((?:at|on) [^.,]+ security stack)(?=\.|$)/gi,
    "$2 from $1 $3 and $4 from $1 $5",
  ],
  [
    /\b(if this digimon has [^.,]+ in its digivolution cards, ?[^.]+\. ?if )there(?:'s| is) (an? [^.,]+? card)(?=,)/gi,
    "$1this digimon has $2 in its digivolution cards",
  ],
  [
    /\b(when (?:an|(?:one|any) of your) opponent's [^.,]+? attacks,[^.]*,) ?the attacking digimon gets? /gi,
    "$1 that digimon gets ",
  ],
  [
    new RegExp(
      `\\bfor each (color|card) in this ?(${names}) ?trait digimon's digivolution cards, ?it (gets|gains) ([^.,]+)`,
      "gi",
    ),
    "while this digimon has the $2 trait, it $3 $4 for each $1 in its digivolution cards",
  ],
  [
    new RegExp(
      `\\b(for each (?:[a-z]+ )?card) (${ownStack}) (with ?[^.]+?)(?=, ?(?:this digimon|it) (?:gains|gets)\\b)`,
      "gi",
    ),
    "$1 $3 $2",
  ],
  [
    new RegExp(
      `(?<=^(?:\\[[^\\]]+\\] ?)+)(${rival}) effects (?:don't|do not) affect (this digimon(?: with ?[^.,]+?)?) and it (?=gets|gains)`,
      "gi",
    ),
    "$2 isn't affected by $1 effects and ",
  ],
  [
    /\b(gains? all (?:\[[^\]]+\] ?)?effects (?:of|on) (?:all )?(?:digimon )?cards with ?\[[^\]]+\]) ?and ?(?=\[[^\]]+\] ?in their names\b)/gi,
    "$1 or ",
  ],
  [
    /\b(for (?:each|every) of your (tamers|digimon)'?s? colors, ?and gains? ?[^.,]+? ?for (?:each|every) \d+ of )their colors\b/gi,
    "$1your $2' colors",
  ],
  [
    /^(\[(?:all turns|your turn|opponent's turn)\] ?when an opponent's digimon is deleted, ?[^.]+?) for each of your opponent's digimon deleted(?=\.?$)/gi,
    "$1",
  ],
  [
    /^(\[(?:all turns|your turn|opponent's turn)\] ?when another digimon is deleted, ?[^.]+?) for each digimon deleted(?=\.?$)/gi,
    "$1",
  ],
  [/\b(while you have \d+ or more memory,[^.]+\. ?while you have \d+ or (?:less|fewer))(?=,)/gi, "$1 memory"],
  [
    /(?<=^(?:\[[^\]]+\] ?)+)this digimon with ?([^.,]+?) (can't have less than \d+ dp), ?and (your opponent's effects can't trash) its (?=stacked cards\b)/gi,
    "while this digimon has $1, this digimon $2. while this digimon has $1, $3 this digimon's ",
  ],
  [
    /\bwhen digivolving (one|any) of your ([^.,]+?) into (an? (?:digimon )?card) (?:in your hand (with ?[^.:]{1,200}?)|(with ?[^.:]{1,200}?) in your hand),? ?(?=(?:you may|by) [^.,]+(?: to |, ?)reduce the )/gi,
    "when $1 of your $2 would digivolve into $3 $4$5 in your hand, ",
  ],
  [
    new RegExp(
      `\\b(${lasting})(, ?\\d+ of [^.,<]+? gains? ?)(<[^<>]+>)\\.? ?(if [^.,]+, ?)(\\d+ of [^.,<]+? gain )it instead\\b`,
      "gi",
    ),
    "$1$2$3. $4$5$3 $1 instead",
  ],
  [
    new RegExp(
      `\\b(${lasting})(, ?[^.]*?(?:gains|gets) ?[^.,]+?) ?and, ?(if [^.,]+), ?((?:gets|gains) ?[^.,]+)(?=\\.|$)`,
      "gi",
    ),
    "$1$2. $3, it $4 $1",
  ],
  [
    new RegExp(
      `\\b(${lasting})(, ?[^.]+\\.? ?if during an attack, ?it) also ((?:isn't|gets|gains)[^.]+)(?=\\.|$)`,
      "gi",
    ),
    "$1$2 $3 $1",
  ],
  [/\b(placing [^.,]+? under that digimon) as one of its digivolution cards(?=,)/gi, "$1"],
  [/\btreat (this tamer) as (an? [^.,]+? digimon)\b/gi, "$1 is also treated as $2"],
  [
    /(?<=\bthis digimon has ?)(\[[^\]]+\](?:(?:, ?(?:or ?)?| ?or ?)\[[^\]]+\])*), ?(other than ?\[[^\]]+\]), ?(in (?:one|any) of its traits)\b/gi,
    "$1 $3 ($2)",
  ],
  [
    /^((?:\[[^\]]+\] ?)+when this digimon is blocked, ?(?:it|this digimon) gets [+-]\d+ dp)(?=\.?$)/gi,
    "$1 for the turn",
  ],
  [/(?<=<[^<>]+>) ?(?=while [^.,]+, ?(?:all of |this digimon |it )[^.]+\.?$)/gi, ". "],
  [
    /^((?:\[[^\]]+\] ?)+this digimon gains all colors in its digivolution cards), ?and (?=[+-]\d+ dp\b)/gi,
    "$1. this digimon gets ",
  ],
  [
    /(?<=\bmay gain ?<[^<>]+> ?for the turn and attack)\. ?at the end of (?:that|the) attack, ?delete (?:it|that digimon)\b/gi,
    " and delete it at the end of that attack",
  ],
  [/\bchoose (\d+ of your [^.,]+? digimon) and it (?=attacks )/gi, "$1 "],
  [
    /(?<=^\[breeding\][^.]*\bwould leave the battle area[^.,]*, ?by moving this digimon )to (?=(?:the )?battle area,)/gi,
    "from the breeding area to ",
  ],
  [
    /\byou (?:can|may) (suspend this tamer) to (?=hatch\b)/gi,
    (_text, cost = "") => `by ${cost.replace("suspend", "suspending")}, `,
  ],
  [/\bfor each color (?=digimon and tamers have\b)/gi, "for each color your "],
  [
    /\b(?:if|when) (this tamer|one of your (?:[a-z]+ )?digimon) digivolves( into [^.,:]+)?, ?(?=(?:by [^.:]+, ?)?reduce the [^.:,]+ by \d+\.?$)/gi,
    "when $1 would digivolve$2, ",
  ],
];
