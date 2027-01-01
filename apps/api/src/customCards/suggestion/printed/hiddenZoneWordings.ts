import type { WordingRewrite } from "#api/customCards/suggestion/printed/WordingRewrite";

const colors = "red|blue|yellow|green|black|purple|white";
const paid = "deleting|paying|placing|returning|revealing|suspending|trashing|unsuspending";

export const hiddenZoneWordings: readonly WordingRewrite[] = [
  [/(?<=<draw (\d{1,2})> ?\.?) ?\(draw \1 cards? from your deck\.?(?= ?(?:・|$))/gi, ""],
  [/\btraitand\b/gi, "trait and"],
  [
    /\btrash(ing)? (\d{1,2}) cards? from the top of (your|your opponent's|their) deck\b/gi,
    (_text, ending = "", count = "", owner = "") =>
      `trash${ending} the top ${count === "1" ? "card" : `${count} cards`} of ${owner} deck`,
  ],
  [new RegExp(`((?:^|[\\].:・] ?)by (?:${paid}) [^.,]{1,160})\\. ?(?=you may )`, "gi"), "$1, "],
  [/(?<=(?:\band|[,.]) ?)digimon (?=isn't affected\b)/gi, "this digimon "],
  [/\)(?=and [a-z])/gi, ") "],
  [
    /\bplay (?:up to )?(\d+ (?:\[[^\]]{1,60}\]|[^.[]){1,160}?) (from your (?:hand|trash)(?: or (?:hand|trash))? without paying (?:the|their) (?:play )?costs?)\. ?this effect can't play cards (?:of|with) the same (level|name)s?(?=\.|$)/gi,
    "play up to $1 with different $3s $2",
  ],
  [
    /(?<=\bplay [^.]{1,200} for its (?:memory |play )?cost)\. ?if you play an? digimon card(?: with digixros requirements)? (?:by|with) this effect, ?you may (?:also )?place cards from your (hand|trash) (?:in|under) (?:its |the )?digivolution cards for a digixros\b/gi,
    " and may use cards from your $1 as digixros materials",
  ],
  [
    /\b(if [^.,]{1,120}), ?(choose 1 of (?:your|your opponent's|their) [^.,]{1,80})\. ?if ((?!you do\b|this effect\b)[^.,]{1,160} the chosen (?:digimon|tamer)), ?(?=(?:un)?suspend it\b|delete it\b|return it\b|it (?:gets|gains)\b)/gi,
    "$2. $1 and $3, ",
  ],
  [
    /(?<=\bhave this digimon battle [^.]{1,120})\. ?compare the number of digivolution cards instead of dp in this battle\b/gi,
    ", comparing the number of digivolution cards",
  ],
  [/\bactivate one (?=of the (?:following effects|effects below)\b)/gi, "activate 1 "],
  [/\ball of your ?(\[[^\]]{1,60}\]) ?and ?(\[[^\]]{1,60}\])(?= ?(?:[.,]|$))/gi, "all of your $1 or $2"],
  [
    new RegExp(
      `\\b(\\d+) cards? that (?:is|are) either (${colors}) with ?((?:\\[[^\\]]{1,60}\\](?: ?(?:,|or|/) ?)?){1,6} ?in (?:its|their) (?:names?|texts?|traits)) or with ?((?:\\[[^\\]]{1,60}\\](?: ?(?:,|or|/) ?)?){1,6} ?in (?:its|their) (?:names?|texts?|traits)) (?=among them\\b)`,
      "gi",
    ),
    "$1 $2 cards with $3 or cards with $4 ",
  ],
  [
    /\bfor the turn, ?(this digimon gets? \+\d{1,5} dp) and, ?to (\d+ of (?:their|your opponent's) [^.,]{1,80}), ?give (-\d{1,5} dp) (for each [^.,]{1,80})/gi,
    "$1 for the turn. then, $2 gets $3 $4 for the turn",
  ],
  [
    new RegExp(
      `\\breveal (1 (?:[^.,]{1,60} )?card) (in|from) your hand\\. ?if it(?:'s| is) (?:(${colors})|(an? [^.,]{1,80}?)(?: card)?), ?place it (?:on|at the) (top|bottom) of your security stack face[ -]down\\. ?if it(?:'s not| isn't| is not), ?return it to (?:the|your) hand`,
      "gi",
    ),
    (_text, cards = "", place = "", color, look, end = "") =>
      `reveal ${cards} ${place} your hand and place it at the ${end} of your security stack face down if it is ${color ? `a ${color}` : look} card`,
  ],
  [
    /\bchoose 1 (?:of your )?opponent's digimon and (delete|return) the chosen digimon and all of your opponent's digimon with the same (level|play cost|dp)\b/gi,
    "choose 1 of your opponent's digimon and $1 all of your opponent's digimon with the same $2 as the chosen digimon",
  ],
  [
    /\b((?:delete|return|suspend) 1 of your opponent's digimon) with as (?:high|low) or (higher|lower) an? (level|play cost|dp) as 1 of (your [^.,]{1,80}?)(?=[.,]|$| to (?:the bottom|the top|its owner's|the hand))/gi,
    "choose 1 of $4. $1 with a $3 equal to or $2 than the chosen digimon",
  ],
  [
    /\b(by returning 1 of your digimon to [^.,]{1,40}, ?(?:delete|return) 1 of your opponent's digimon) with (?:an? )?level equal to or (higher|lower) (?:than|to) your digimon\b/gi,
    "$1 with a level equal to or $2 than the returned digimon",
  ],
  [
    /(\breveal the top \d+ cards of your deck\. ?[^.]{1,300}? among them [^.]{1,120})\. ?(for (?:each|every) [^.]{1,160}?, ?add \d+ to this effect's [a-z ]{1,20} maximum)\. ?((?:place|return|trash) the (?:rest|remaining)\b[^.]{0,80})/gi,
    "$1. $3. $2",
  ],
  [
    /(\breveal the top \d+ cards of your deck\. ?(?:\[[^\]]{1,60}\]|[^.[]){1,300}? among them (?:\[[^\]]{1,60}\]|[^.[]){1,120})\. ?((?:delete|return|suspend) \d+ of (?:\[[^\]]{1,60}\]|[^.[]){1,160}? for (?:each|every) [^.]{1,80}? played (?:by|with) this effect)\. ?((?:place|return|trash) the (?:rest|remaining)\b[^.]{0,80})/gi,
    "$1. $3. then, $2",
  ],
  [
    /\byou may (trash any number of cards from the top of your security stack until you have \d+ or more remaining) to /gi,
    "$1. ",
  ],
  [
    /\bif this effect (delete|place|play|return|suspend|trash)(?:e?s)(?=,)/gi,
    (_text, verb = "") => `if this effect ${verb}${/e$/i.test(verb) ? "d" : "ed"}`,
  ],
  [
    /\b(?:if|when) (?:an|your) opponent's effect would delete (this digimon|(?:any|one) of your [^.,]{1,80}?) or return (?:it|them) to (?:its owner's |their owners' |your )?hands? or decks?(?=,)/gi,
    "when $1 would be deleted or returned to hand or deck by an opponent's effect",
  ],
  [
    /\byou may prevent it from leaving play by ((?:deleting|placing|returning|suspending|trashing) [^.,]{1,160})(?=\.|$)/gi,
    "by $1, prevent it from leaving play",
  ],
  [
    /\bwhen cards are placed face up in your security stack, ?if any of them have (the ?\[[^.,]{1,80}?\] ?trait)(?=, ?)/gi,
    "when face-up cards with $1 are placed in your security stack",
  ],
  [
    /\b(when you play an? (?:[^.,]{1,60} )?digimon\b[^.,]{0,60}, ?[^.]{0,80}\bof your opponent's digimon) of the same level\b/gi,
    "$1 with the same level as that digimon",
  ],
  [
    /\b(when an opponent plays an? (?:[^.,]{1,60} )?digimon, ?by revealing 1 (?:digimon )?card) of the same level in your hand\b/gi,
    "$1 with the same level as that digimon in your hand",
  ],
  [
    /\b((?:this digimon|it) )isn't returned to hand or deck by an opponent's effect\b/gi,
    "$1can't be returned to hand or deck by your opponent's effects",
  ],
];
