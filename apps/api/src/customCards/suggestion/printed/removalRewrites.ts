import type { WordingRewrite } from "#api/customCards/suggestion/printed/WordingRewrite";

const color = "red|blue|yellow|green|black|purple|white";

export const removalRewrites: readonly WordingRewrite[] = [
  [/\b(gets? [+-]\d{4,5}) (?=(?:for the turn|until)\b)/gi, "$1 DP "],
  [/(?<=(?:^|[\].:,] ?|\bthen )trash )(?=opponent's (?:top |bottom )?security cards?\b)/gi, "your "],
  [/(?<=\[when digivolving\] ?)when (?=dna digivolving, ?)/gi, "if "],
  [
    /\bchoose any number of ((?:your opponent's|their) [^.,]{1,120}? or less),? and delete them\b/gi,
    "delete any number of $1",
  ],
  [
    /\bdelete any of ((?:your opponent's|their) [^.,]{1,60}?) with dp adding up to (\d+)(?: or less)?\b/gi,
    "delete up to $2 DP total worth of $1",
  ],
  [
    /\bit gets \+(\d+) to the maximum (?:of )?(?:its |this )?dp-based deletion effects?\b/gi,
    "add $1 to this effect's DP-based deletion maximum",
  ],
  [
    /(?<=^(?:\[[^\]]{1,60}\] ?)*)(delete 1 of [^.,]{1,80}? with as much or (?:less|more) dp as this digimon) (with ?(?:\[[^\]]{1,60}\](?: ?or ?)?){1,4} ?in its name)(?=\.|$)/gi,
    (_text, deletion = "", name = "") => `if this digimon has${name.slice(4)}, ${deletion}`,
  ],
  [
    /\b(?:among|of) (your opponent's (?:digimon|tamers?)(?: (?:and|or) (?:digimon|tamers?))?), ?delete (\d+) (?=with the (?:lowest|highest) )/gi,
    (_text, cards = "", count = "") => `delete ${count} of ${cards.replace(/ and /i, " or ")} `,
  ],
  [
    /\byou may place ([^.,]{1,160}? from your hand at the (?:top|bottom) of this digimon's digivolution cards) to prevent effects from deleting (?:it|this digimon) or reducing its dp (until [^.,]{1,60}|for the turn)(?=\.|$)/gi,
    "by placing $1, this digimon can't be deleted by effects or have its DP reduced $2",
  ],
  [
    /\byou may reveal ([^.,]{1,120}?) from your hand,? and place (?:it|them) (?:on|at the) (top|bottom) of your deck to (?=[a-z])/gi,
    "you may return $1 from your hand to the $2 of your deck to ",
  ],
  [
    /\byou may trash all of the digivolution cards of (1 of your ?[^.,]{1,80}?),? ?and place it (at the bottom of this digimon's digivolution cards) to digivolve this digimon into\b/gi,
    "by placing $1 $2, this digimon may digivolve into",
  ],
  [
    /\byour opponent may choose (1 of their [^.,]{1,60}?)\. ?if they do, ?((?:switch|change) the (?:attack target|target of (?:the |that )?attack) to) that digimon\b/gi,
    "your opponent may $2 $1",
  ],
  [
    /(?<=^(?:\[[^\]]{1,60}\] ?)*)((?:delete|return|suspend) 1 of your [^.,]{1,80}?) to (?=(?:delete|return|suspend|trash) (?:up to )?\d+ )/gi,
    "$1. if you do, ",
  ],
  [
    /\bsuspend (1 of (?:your opponent's|their) [^.,]{1,60}?) ?and (1 of (?:your opponent's|their) [^.,]{1,60}?)\. ?they can't unsuspend (until [^.,]{1,60}|during [^.,]{1,60})(?=\.|$)/gi,
    "suspend $1. it can't unsuspend $3. suspend $2. it can't unsuspend $3",
  ],
  [
    /(?<=^(?:\[[^\]]{1,60}\] ?)*)for the turn, ?(1 of (?:your opponent's|their|your) [^.,<>]{1,60}? gains ?<[^<>]{1,60}>),? ?and ?(for (?:each|every) [^.,]{1,80}), ?(gets [+-]\d+ dp)(?=\.|$)/gi,
    "$1 for the turn. then, $2, that digimon $3 for the turn",
  ],
  [
    /\bactivate (\d+) of (that (?:card|digimon)|the placed card)'s ?(\[[^\]]{1,40}\]) ?effects?\b/gi,
    "activate $1 $3 effect of $2",
  ],
  [/(?<=(?:^|[.,\]]) ?)(1 of your ?[^.,]{1,160}?) unsuspends(?=[.,]|$)/gi, "unsuspend $1"],
  [
    /\b((?:it|this digimon|that digimon) )(?:can|may) (attack (?:your opponent's|their) digimon)\. ?(?:this effect allows you to attack unsuspended digimon as well|(?:your opponent's|their) unsuspended digimon can also be attacked with this effect)(?=\.|$)/gi,
    "$1may $2 even if unsuspended",
  ],
  [
    /\bplace the option card used (?:with|by) this effect ((?:on top of|at the top of) your security stack(?: face[ -]down)?)(?: instead of placing it in(?:to)? (?:your|the) trash)?(?=\.|$)/gi,
    "place the used option card $1",
  ],
  [/(?<=\btrash your opponent's (?:top|bottom) security )cards (?=for (?:each|every) )/gi, "card "],
  [/\bit can be digivolved into (?=an? ?\[)/gi, "this digimon may digivolve into "],
  [
    /\bby returning ((?:1 ?\[[^\]]{1,60}\], ?){1,3}and 1 ?\[[^\]]{1,60}\])(?= ?from your trash\b)/gi,
    (_text, cards = "") => `by returning ${cards.replace(/, ?(?:and )?/gi, " and ")}`,
  ],
  [/\bby choosing (1 of (?:your|their) [^,.]+), ?(?!delete the chosen digimon\b)/gi, "you may choose $1. "],
  [
    /\b(\d+) each of (your opponent's|their|your) (level \d+(?:, ?level \d+)*),? and (level \d+) (digimon)\b/gi,
    (_text, count = "", owner = "", levels = "", last = "", kind = "") =>
      `${levels.replace(/level \d+/gi, `${count} of ${owner} $& ${kind}`)} and ${count} of ${owner} ${last} ${kind}`,
  ],
  [
    /\b((delete|suspend|return) (?:up to )?(\d+) of (?:your opponent's|their) [^.]+\. ?if [^.,]+, ?)\2 (\d+)(?: such (?:digimon|tamers?)| of (?:them|those digimon))?(?: to (?:the|their) hand)? instead\b/gi,
    (text, lead = "", verb = "", usual = "", raised = "") =>
      Number(raised) > Number(usual)
        ? `${lead}add ${Number(raised) - Number(usual)} to the maximum number this effect may ${verb}`
        : text,
  ],
  [/\bgive (1 of (?:your opponent's|their|your) [^.<>"]+?) ?(?=(?:<[^<>]+>,? ?(?:and ?)?)+")/gi, "$1 gains "],
  [
    /\bchoose ((?:up to )?\d+ digivolution cards?) (?:of|from|under) ([^.]+?),? and trash (?:it|them)\b/gi,
    "trash any $1 of $2",
  ],
  [
    /\bchoose (an?|\d+|up to \d+) digimon (?:digivolution )?cards? (?:placed under|under|in the digivolution cards of) (?:one|1) of your digimon,? and play (?:it|them) as (?:an)?other digimon\b/gi,
    (_text, count = "") =>
      `play ${/^an?$/i.test(count) ? "1" : count} Digimon cards from 1 of your Digimon's digivolution cards`,
  ],
  [
    /\b(?:(\d+|one|all|any|each)(?: of the)? )?enemy (?=(?:digimon|tamers?)\b)/gi,
    (_text, count = "") => (count ? `${count} of your opponent's ` : "your opponent's "),
  ],
  [
    /\bdelete any number of (your opponent's|their) ([^.,]{1,60}?) (?:whose|with an?) (?:total|combined) (dp|levels?|play costs?) (?:of |is |are |(?:adds?|adding) up to )?(\d+) or less\b/gi,
    (_text, owner = "", cards = "", attribute = "", limit = "") =>
      `delete up to ${limit} ${attribute.replace(/^(level|play cost)s?$/i, "$1s'")} total worth of ${owner} ${cards}`,
  ],
  [
    /\b(delete (?:an?|one|\d+) of [^.]+\. ?)if you (?:can't|couldn't)(?: do so)?, ?/gi,
    "$1If this effect didn't delete, ",
  ],
  [
    /\b(this digimon|1 of (?:your opponent's|their|your) (?:other )?digimon)'s original dp (?:becomes|changes to|is changed to) (\d+)\b/gi,
    "change the original DP of $1 to $2",
  ],
  [
    new RegExp(`\\b(digimon (?:is|are)) also (?:treated as )?(?:being |an? )?(${color})(?: digimon)?\\b`, "gi"),
    "$1 also treated as $2",
  ],
  [/\b(from the (?:top|bottom) of) each of (?=your opponent's|their)/gi, "$1 all of "],
  [
    /\bunder (1 of your [^.,]+?|this digimon) (?:(?:in any order )?as|at the bottom of) its( bottom)? digivolution cards?\b/gi,
    (_text, host = "") => `as ${host}'s bottom digivolution cards`,
  ],
  [
    new RegExp(
      `\\binto being (${color}) and having (\\d+) dp and an original name of ?(?=\\[)|\\binto an? (${color}) digimon with (\\d+) dp(?: and|,) (?:an|the) (?:original |base )?name(?: of)? ?(?=\\[)`,
      "gi",
    ),
    (_text, hue = "", power = "", shade = "", strength = "") =>
      `into a ${hue || shade} Digimon with ${power || strength} DP and an original name of `,
  ],
  [
    new RegExp(
      `\\bchange the (?:base|original) name, ?color,? and dp of (1 of (?:your opponent's|their|your) [^.,]+?) to ?(\\[[^\\]]+\\]), ?(${color}),? and (\\d+)(?: dp)?\\b`,
      "gi",
    ),
    "change $1 into a $3 Digimon with $4 DP and an original name of $2",
  ],
  [
    /\b(\d+) ((?:[a-z]+ )*cards) with different names and (?=(?:the ?)?\[[^\]]+\] ?trait\b)/gi,
    "$1 differently named $2 with ",
  ],
  [/\btrash (\d+) cards? under (?=\d+ of (?:your opponent's|their)\b)/gi, "trash any $1 digivolution card under "],
  [/\b(?:from|for) (1 of (?:your opponent's|their) [^.,]+?), ?(trash any \d+ digivolution cards?)\b/gi, "$2 of $1"],
  [/\b(1 of your [^.,]{1,80}? gains ?[^.]{1,120}?) ?and that digimon attacks\b/gi, "$1 and attacks"],
  [/(?<=\bcards in their hand, ?they trash \d+) of them\b/gi, " cards in their hand"],
  [/\bif they have (?=\d+ or (?:fewer|less|more) cards in their hand\b)/gi, "if your opponent has "],
  [/\(other than ?\[[^\]]+\],[^()]+\)/gi, (excluded) => excluded.replace(/\],? ?(?:(?:and|or) ?)?\[/gi, "]/[")],
  [
    /\b(your opponent chooses 1 of their (digimon|tamers)\. ?(?:then, ?)?delete all of their )other \2\b( with the same [a-z ]+ as (?:it|that digimon)\b)?/gi,
    "$1$2$3 other than the chosen $2",
  ],
  [/\bin this card's digivolution cards\b/gi, "in this Digimon's digivolution cards"],
  [/\bif this digimon had (?=[^,.]+ in its digivolution cards\b)/gi, "if this digimon has "],
  [/\b(levels?) that add up to\b/gi, "$1 add up to"],
  [
    /\bif you have an? ((?:digimon|tamer)(?: in play)? with ?[^.,]+?), ?(by [^.,]+, ?|you may pay [^.,]+? to )place this card under (?:1 of those|that) (?:digimon|tamers?)\b/gi,
    (_text, host = "", cost = "") =>
      `if you have a ${host}, ${cost}place this card under 1 of your ${host.replace(/ in play\b/i, "")}`,
  ],
  [
    /(?<=\bplay this card [^.]+\. ?)(at (?:turn end|the end of (?:the|this) turn)), ?delete this digimon\b/gi,
    "$1, delete the just played Digimon",
  ],
];
