import type { WordingRewrite } from "#api/customCards/suggestion/printed/WordingRewrite";

const ownStack = "from this Digimon's digivolution cards";
const name = String.raw`\[[^[\]]{1,60}\]`;

export const printedRepairs: readonly WordingRewrite[] = [
  [
    new RegExp(
      `(?<=\\b(?:play|use|trash|return|place) (?:up to )?\\d+ [^.,]{0,80}\\bcards?) (?=the ?${name} ?trait\\b)`,
      "gi",
    ),
    " with ",
  ],
  [new RegExp(`\\b(with|or) the ?(${name}) ?(?=(?:in|from) (?:your|the) (?:hand|trash)\\b)`, "gi"), "$1 the $2 trait "],
  [/\bany (?=your ?(?:\[|digimon\b|tamers?\b))/gi, "any of "],
  [/(?<=\bby playing )(?=level \d+ [^.,]{0,80}\bcard from\b)/gi, "1 "],
  [/\balong with (?=\d)/gi, "and "],
  [new RegExp(`\\b(\\d+) each of ?(${name}) ?and ?(${name})(?= ?from\\b)`, "gi"), "$1 $2 and $1 $3"],
  [
    /\b(\d+) each of (level \d+) and (level \d+) ?((?:\[[^[\]]{1,60}\]|[^.,[\]]){1,80}?) cards(?= from\b)/gi,
    "$1 $2 $4 card and $1 $3 $4 card",
  ],
  [
    /(?<=[.:・] ?)(from your (?:hand|trash)), ?(ignoring [^.,]{1,60}? and without paying the cost), ?(it may digivolve into [^.,]{1,160})(?=\.|$)/gi,
    "$3 $1, $2",
  ],
  [
    /(?<=, ?)from this digimon's digivolution cards, ?(you may place (?:up to )?\d+) ?([^.,]{1,120}?) cards? (under 1 of your [^.,]{1,60}?) and play 1 ?([^.,]{1,120}?) card (?=without paying)/gi,
    (text, place = "", look = "", host = "", repeated = "") =>
      look.replace(/ digimon$/i, "") === repeated.trim()
        ? `${place} ${look} cards ${ownStack} ${host} and play 1 ${look} card ${ownStack} `
        : text,
  ],
  [
    /\bfrom your battle area, ?link cards,? or trash (?=as 1 of your\b)/gi,
    "from your battle area or link cards or trash ",
  ],
  [
    /\b((?:it|that digimon) may attack your opponent's digimon)\. ?your opponent's unsuspended digimon can also be attacked with this effect\b/gi,
    "$1 regardless of orientation",
  ],
  [
    /(?<=, ?)from this digimon's digivolution cards, ?(you may place (?:up to )?\d+ [^.,]{1,120}? cards?) (?=under )/gi,
    "$1 from this Digimon's digivolution cards ",
  ],
  [
    /\b((?:by returning|you may return) 1 of your (?:other )?digimon to (?:its owner's|your|the) hand\b[^.]{1,200})\. ?trash all of the digivolution cards of your digimon(?=\.?$)/gi,
    "$1",
  ],
  [
    /\bactivate (\d+) of (the placed card|the card placed by this effect|that card)'s ?(\[[a-z ]{2,30}\]) ?(?:effects? ?)?(?=as )/gi,
    "activate $1 $3 effect of $2 ",
  ],
  [
    /\bwith the same color as the (chosen|deleted) (digimon|tamer) (and|with) ?([^.,]{1,120}?) ?(?=from your (?:hand|trash)\b)/gi,
    (_text, state = "", kind = "", link = "", look = "") =>
      `${link === "and" ? "with" : link} ${look} with the same color as the ${state} ${kind} `,
  ],
  [
    /\b(by [^.]{0,80}\bplacing this card [^.]{1,200}) the digimon this (?:card )?was placed under\b/gi,
    "$1 that digimon",
  ],
  [/\b(other than [^.,]{1,80}), ?(none of your opponent's digimon can suspend until [^.,]{1,40})(?=\.|$)/gi, "$2, $1"],
  [
    new RegExp(
      `\\bplace (1 ?${name}) ?and (1 ?${name}) ?(from your trash under 1 of your ?${name}) ?(?:cards?|tamers?)? ?(?:in any order)? and digivolve into this card as if the tamer is `,
      "gi",
    ),
    "by placing $1 and $2 $3, digivolve it into this card as if that card is ",
  ],
  [/(\bwith a different name that includes )the chosen digimon's(?= name\b)/gi, "$1its"],
  [
    /\bchoose any number of (your opponent's [^.,]{1,80}?) whose combined play costs are less than or equal to the play cost of (1 of your ?[^.,]{1,120}?), ?and delete all of the chosen cards\b/gi,
    "delete any number of $1 whose combined play costs are less than or equal to the play cost of $2",
  ],
  [
    /\b(by deleting 1 of your (?:other )?digimon, ?delete 1 of your opponent's digimon) whose level is less than or equal(?=\.)/gi,
    "$1 with a level less than or equal to the deleted digimon's level",
  ],
  [
    /\b(if you have a digimon (?:in play )?with \d+ or more colors), ?or with (\d+ or more colors) in one of its digivolution cards,/gi,
    "$1 or under such a digimon lies one with $2,",
  ],
  [
    /(?<=\bplay 1 ?[^.]{1,200}\. ?)(\[on play\] ?effects on digimon played by this effect don't activate), ?and they gain ?/gi,
    "$1. It gains ",
  ],
  [
    /\b(cards?) with a play cost (\d+) (higher|lower) than that digimon (from your (?:hand or trash|trash or hand|hand|trash)) /gi,
    "$1 $4 with a play cost $2 $3 than that digimon ",
  ],
  [
    /\b(choose 1 (?:other |of [^.]{1,60}? ?)?digimon\. ?by playing )(?:an? |1 )?([^.,]{1,80}? from )it'?s (?=digivolution cards, ?delete the chosen digimon\b)/gi,
    "$11 $2the chosen digimon's ",
  ],
  [
    /\b(?:you may pay up to (\d+) memory\. ?if you do|by paying up to (\d+) memory), ?(this digimon gets \+\d+ dp for the turn) for each memory (?:you )?paid(?: (?:by|with) this effect)?(?=\.|$)/gi,
    (_text, offered = "", paid = "", change = "") =>
      `${change} for each of up to ${offered || paid} memory you may pay`,
  ],
];
