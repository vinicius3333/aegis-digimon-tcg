import type { WordingRewrite } from "#api/customCards/suggestion/printed/WordingRewrite";

const names = String.raw`\[[^[\]]{1,60}\](?:(?:, ?(?:or )?| ?or |\/)\[[^[\]]{1,60}\]){0,5}`;
const traitEnd = String.raw`(?=(?:,| ?(?:\bin|\bfrom|\bgains?|\bto|\band|\bamong|\bwould|\bcard|\bdigimon)\b))`;

export const draftWordings: readonly WordingRewrite[] = [
  [/\bchose (?=\d)/gi, "choose "],
  [/\bwith (?=with\b)/gi, ""],
  [/\bdigivolve in to\b/gi, "digivolve into"],
  [/\bwithout playing the costs?\b/gi, "without paying the cost"],
  [/(?<=\] )in (?:the )?(text|name)\b/gi, "in its $1"],
  [new RegExp(`\\bwith the (${names}) (?=in (?:its (?:text|name|traits)|any of its traits)\\b)`, "gi"), "with $1 "],
  [/(?<=\bwith \[[^[\]]{1,60}\])\/(?=\[[^[\]]{1,60}\] in any of its traits\b)/gi, " or "],
  [new RegExp(`\\bwith (${names}) trait${traitEnd}`, "gi"), "with the $1 trait"],
  [/\b1 (?:card|digimon|tamer) with (\[[^[\]]{1,60}\]) as the exact name\b/gi, "1 $1"],
  [/(?<=\b1 \[[^[\]]{1,60}\] or )with (\[[^[\]]{1,60}\]) as the exact name\b/gi, "$1"],
  [
    new RegExp(`\\bdigivolve into an? (${names}) trait digimon(?: card)?(?! card)\\b`, "gi"),
    "digivolve into a Digimon card with the $1 trait",
  ],
  [/\bplay a (?=level \d+ digimon card\b)/gi, "play 1 "],
  [/\bwhile your trash has (\d+ or more \[[^[\]]{1,60}\])/gi, "while you have $1 in your trash"],
  [/\bif your hand has (?:at least (\d+)|(\d+) or more) cards\b/gi, "if you have $1$2 or more cards in your hand"],
  [/\bif you have an? (digimon|tamer) at most (\d+)\b/gi, "if you have $2 or fewer $1s"],
  [
    new RegExp(
      `(?<=\\bif you have a (digimon|tamer) with the )(\\[[^[\\]]+\\]) or (\\[[^[\\]]+\\]) trait, ?([^.]+)\\. ?if you have both(?=,)`,
      "gi",
    ),
    (_text, kind = "", first = "", second = "", reward = "") =>
      `${first} or ${second} trait, ${reward}. Then, if you have a ${kind} with the ${first} trait and a ${kind} with the ${second} trait`,
  ],
  [/\bif you did(?=,)/gi, "if you do"],
  [/\byou may trash (?:the|your) top security card\b/gi, "you may trash your top security card"],
  [/\b(trash \d+ digivolution cards?) of (?=all of your opponent's digimon\b)/gi, "$1 from "],
  [/\btrash 1 digivolution card of ([^.()]+?) ?\(from the (bottom|top)\)/gi, "trash the $2 digivolution card of $1"],
  [
    new RegExp(
      `(?<=\\b(?:play|use) \\d+ (?:option card|${names})) (?:in|under) (this digimon)(?:'s digivolution cards)?(?= without\\b)`,
      "gi",
    ),
    " from $1's digivolution cards",
  ],
  [/\bfrom your security (?=or trash\b)/gi, "from your security stack "],
  [
    /(?<=\b(?:suspend|delete|return) \d+ of (?:your opponent's|their) )as high or lower play cost (digimon or tamers|digimon|tamers)/gi,
    "$1 with as high or lower a play cost as this Digimon",
  ],
  [/(?<=\bdoesn't activate )any (\[security\] effects) on (?=option cards it checks\b)/gi, "$1 of "],
  [/(?<=^\[(?:your turn|all turns|opponent's turn)\] ?this digimon gets [+-]\d+ dp) for the turn(?=\.?$)/gi, ""],
  [
    /\bthis digimon and any of your other digimon may dna digivolve\b/gi,
    "this Digimon and 1 of your other Digimon may DNA digivolve",
  ],
  [/(?<=\bdna digivolve [^.]+\. ?then, ?)while (?=this digimon has [^.]+ gains? [^.]+ for the turn\b)/gi, "if "],
  [
    /\b(?:while|if) this card is a card with (\[[^[\]]{1,60}\]) in its text(?: or with (\[[^[\]]{1,60}\]) in its text)?, ?this card (?=gains\b)/gi,
    (_text, first = "", second = "") => `while this Digimon has ${first}${second && ` or ${second}`} in its text, it `,
  ],
  [
    new RegExp(`\\b(?:while|if) this card is a card with (?:the )?(${names}) trait, ?this card (?=gains\\b)`, "gi"),
    "while this Digimon has the $1 trait, it ",
  ],
  [
    /\bby paying this cost: trash your (top|bottom) security card \(controller: your\), ?([^.()]+?) ?\(if you decline, stop here\)/gi,
    "by trashing your $1 security card, $2",
  ],
  [
    /\bby suspending this card, ?you may digivolve 1 of your digimon into a digimon (?:card )?of (level \d+(?: or (?:lower|higher))?) with (?:the )?(\[[^[\]]{1,60}\]) trait from your (hand|trash)(?: paying the cost)?(?=\.|$)/gi,
    "by suspending this Tamer, 1 of your Digimon may digivolve into a $1 Digimon card with the $2 trait in the $3",
  ],
  [
    /\breveal the top (\d+ cards) of (?:the|your) deck, ?take (1 [^.,]*?(?:\[[^.]*?)?) to the hand(?:,? and take (1 [^.]+?) to the hand)?, ?then place the rest at the (bottom|top) of the deck\b/gi,
    (_text, count = "", first = "", second = "", end = "") =>
      `reveal the top ${count} of your deck. Add ${first}${second && ` and ${second}`} among them to the hand. Return the rest to the ${end} of the deck`,
  ],
  [
    /(?<=\breveal the top \d+ cards of your deck\. ?add 1 (?:(?!among them)[^.])+)\. ?(?=return the rest\b)/gi,
    " among them to the hand. ",
  ],
  [
    /(?<=\breveal the top \d+ cards of your deck\. ?add 1 [^.]+ among them)\. ?(?=return the rest\b)/gi,
    " to the hand. ",
  ],
  [
    /(?<=\breveal the top \d+ cards of your deck\. ?)among them, ?add (1 card [^.]+?) and trash 1 such card ?\./gi,
    "Add $1 among them to the hand and trash 1 such card among them.",
  ],
  [
    /\b(1 of your digimon)((?: with [^.]+?)?) (gains <[^<>]+>) (until the end of your opponent's turn|for the turn), ?then the same target (gets [+-]\d+ dp) \4/gi,
    "$1$2 $3 and $5 $4",
  ],
  [
    /\b(1 of your digimon) (gets [+-]\d+ dp) for the turn, ?then the same target \(matching your digimon\) (gains <[^<>]+>) for the turn, ?then the same target \(matching your digimon\) gains (<[^<>]+>) for the turn, ?then you may attack with the same target \(matching your digimon\)/gi,
    "$1 $2 and $3 and $4 for the turn. Then, that Digimon may attack",
  ],
  [/\bwith a cost reduced by\b/gi, "with the cost reduced by"],
  [
    /\b(place the top card of your deck) and up to 1 card from your trash face down as (this digimon's bottom digivolution card)s\b/gi,
    "$1 face down as $2. Then, you may place 1 card from your trash face down as $2",
  ],
  [/\bin its name in play(?=,)/gi, "in its name"],
  [/\bin (?=hand\b(?! or\b))(?<=\] trait in )/gi, "in the "],
  [
    new RegExp(
      `\\b1 digimon with (\\d+ dp or (?:less|lower|more|higher)) (?:and )?with the (${names}) trait(?= from your (?:hand|trash)\\b)`,
      "gi",
    ),
    "1 Digimon card with the $2 trait and $1",
  ],
  [/\bthe rest of your (?=digimon\b)/gi, "all of your other "],
  [/(?<=\breturn all of your other digimon) at the bottom of your deck\b/gi, " to the bottom of the deck"],
  [
    new RegExp(
      `\\b(?:you may )?all of your digimon of (level \\d+(?: or (?:lower|higher))?) with the (${names}) trait (gain <[^<>]+>) \\(including cards that enter later\\)`,
      "gi",
    ),
    "all of your $1 Digimon with the $2 trait $3",
  ],
  [/(?<=\bgain <[^<>]+> for the turn), ?then (?=all of your\b)/gi, ". Then, "],
  [/(?<=<draw \d+>), ?then (?=if you have\b)/gi, ". Then, "],
  [
    /\breturn (1 cards?) in your hand (with [^.]+?) to (?=the bottom of the deck\b)/gi,
    "return $1 $2 from your hand to ",
  ],
  [
    new RegExp(`(?<=\\] ?)suspend (1 of your (?:${names} trait )?(?:digimon|tamers?)) to (?=(?:play|use) \\d)`, "gi"),
    "by suspending $1, you may ",
  ],
  [/(?<=\bby trashing 1 card [^.,]+(?:hand|\]), ?)you may (?=<draw \d+>)/gi, ""],
  [/\bthen,? shuffle your security stack, ?(?=if\b)/gi, "Then, shuffle your security stack. "],
  [
    /\bwhen digivolution cards are added \(watching this card\): ?you may digivolve this card into (?:a card with )?(1 )?(\[[^[\]]{1,60}\])(?: as the exact name)? from your hand or (?:your )?trash paying the cost(?: \(with the cost reduced by 0\))?/gi,
    "when effects add digivolution cards to this Digimon, this Digimon may digivolve into $2 in the hand or trash",
  ],
  [/\bby suspending this card, ?(?=all of your\b)/gi, "by suspending this Tamer, "],
  [
    /\bfrom this digimon's digivolution cards or your trash (?=to this digimon\b)/gi,
    "from your trash or this Digimon's digivolution cards ",
  ],
  [/\bas the bottom digivolution card of (?=1 of your digimon\. ?then, ?that digimon\b)/gi, "under "],
  [
    /(?<=\bfor each option card in this digimon's digivolution cards, ?trash )(?=\d+ digivolution cards from your opponent's digimon\b)/gi,
    "any ",
  ],
  [
    /\bfor every (\d+) face-down digivolution cards (?:under this digimon|this digimon has), ?(suspend 1 of [^.,]+?)(?=\.|$)/gi,
    "$2 for every $1 of this Digimon's face-down digivolution cards",
  ],
  [/\bwhen this digimon's top stacked card is trashed\b/gi, "when the top stacked card of this Digimon is trashed"],
  [/(?<=\bfrom your hand or )face-up security(?= without\b)/gi, "your face-up security cards"],
  [
    /\bnone of their suspended digimon or tamers can unsuspend in (?=their unsuspend phase\b)/gi,
    "all of their suspended Digimon and Tamers can't unsuspend during ",
  ],
  [
    /(?<=\bsuspend 1 of your opponent's digimon or tamers for every [^.]+\. ?they can't unsuspend )during your opponent's unsuspend phase\b/gi,
    "in their next unsuspend phase",
  ],
  [/\blink this card to (1 of your other digimon)(?: in the battle area)?(?= with\b)/gi, "link this Digimon to $1"],
  [
    /\btrash the bottom digivolution card of all of (?=your opponent's digimon for each\b)/gi,
    "trash 1 digivolution card from all of ",
  ],
];
