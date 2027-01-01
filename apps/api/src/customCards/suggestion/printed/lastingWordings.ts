import type { WordingRewrite } from "#api/customCards/suggestion/printed/WordingRewrite";

const rival = "(?:your opponent's|their)";
const card = "(?:digimon|tamers?)";
const labels = String.raw`(?:\[[^\]]+\] ?)+`;

export const lastingWordings: readonly WordingRewrite[] = [
  [/\buntil then end of\b/gi, "until the end of"],
  [/\bas long as\b/gi, "while"],
  [/(?<=^\[security\][^・]*)until the end of your next turn\b/gi, "until the end of your turn"],
  [/\bgers (?=[+-]?\d)/gi, "gets "],
  [/\b(gets?|gains?) ([+-]\d{4,5}) (?=for the turn\b|until\b)/gi, "$1 $2 DP "],
  [/\bit digimon (?=gets|gains)/gi, "it "],
  [/(?<=^(?:\[(?:your turn|opponent's turn|all turns)\] ?))this card (?=gets [+-]\d+ dp\b)/gi, "this Digimon "],
  [new RegExp(`(?<=\\b${card})\\. ?(?=with (?:the (?:highest|lowest)|as (?:much|many|high|low))\\b)`, "gi"), " "],
  [/\bplace this card into your battle area\b/gi, "place this card in the battle area"],
  [new RegExp(`^(${labels}when(?:ever)? [^.,:"]+)\\. ?(?=[a-z<])`, "gi"), "$1, "],
  [new RegExp(`\\bto (\\d+ of ${rival} [^.,]+?),? give (?=[+-]\\d|<)`, "gi"), "to $1, give "],
  [/\bnone of (your opponent's|their|your) ([^.,]+?) are affected by\b/gi, "all of $1 $2 aren't affected by"],
  [/(?<=\baren't affected by [^.,]+ effects), ?and they (?=gets?\b|gains?\b)/gi, " and "],
  [/\bis unaffected by ([^.,]+ effects),? ?and (?=gets?\b|gains?\b)/gi, "isn't affected by $1 and "],
  [
    new RegExp(
      `\\b(${rival}) (digimon|tamer|option)(?:'s|s')? effects (?:don't|do not) affect ((?:this digimon and )?\\d+ of your (?:(?! and it\\b)[^.,])+?)(?= until\\b| for the turn\\b|[.,]|$)`,
      "gi",
    ),
    "$3 isn't affected by $1 $2 effects",
  ],
  [/\bcan(?:not|'t) activate (?:its|their) ?(?=\[)/gi, "can't activate "],
  [/\band (?:that digimon's|its) ?(\[[^\]]+\]) ?effects don't activate\b/gi, "and can't activate $1 effects"],
  [/(?<=\byour opponent's digimon\b[^:]*)\bits owner's (?=next unsuspend phase)/gi, "your opponent's "],
  [/\byour opponent's cards (?=(?:don't|can't) unsuspend\b)/gi, "all of your opponent's Digimon and Tamers "],
  [
    new RegExp(
      "(?<=\\bsuspend (?:[2-9]|up to \\d|all) [^.]+\\. ?)cards (?:this effect suspended|suspended (?:by|with) this effect) (?=(?:don't|can't) unsuspend\\b)",
      "gi",
    ),
    "they ",
  ],
  [
    /\b(all of your (?:red|blue|yellow|green|black|purple|white)) and ?(?=\[[^\]]+\] ?trait (?:digimon|tamers?)\b)/gi,
    "$1 or ",
  ],
  [/(?<=^(?:\[[^\]]+\] ?)+)during attacks, ?/gi, "while during an attack, "],
  [
    /(?<=^(?:\[[^\]]+\] ?)+)when you have (?=(?:an? |\d+ or more )[^.,]+(?:,| in play,) ?this digimon (?:can|gets|gains)\b)/gi,
    "while you have ",
  ],
  [
    /(?<=^\[when attacking\](?: ?\[[^\]]+\])? ?)when this digimon attacks (?=(?:a player|your opponent), ?if )/gi,
    "if attacking ",
  ],
  [
    /(?<=\bthis digimon gets [+-]\d+ dp),? when battling (?=(?:an opponent's|(?:one of )?your opponent's) )/gi,
    " while this digimon is battling ",
  ],
  [
    /\b(gets -\d+ dp (for the turn|until [^.]+?))\. ?(?:then, ?)?((?:if|for (?:each|every)) [^.,]+, ?)increase (?:the dp reduction of this effect|this effect's dp reduction) by -?(\d+)(?: dp)?/gi,
    "$1. $3it gets -$4 DP $2",
  ],
];
