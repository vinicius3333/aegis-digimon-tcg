const sameWordings: readonly (readonly [RegExp, string])[] = [
  [/>\./g, ">"],
  [/ ?(\{[^{}]*\}) ?/g, " $1 "],
  [/\ban \{/g, "a {"],
  [/\b(?:in|from) (?:your|the) (hand|trash)\b/g, "from $1"],
  [/\bto (?:your|the|their|its owner's|their owners?') hands?\b/g, "to hand"],
  [/\bof (?:their|its owner's|their owners?') decks?\b/g, "of the deck"],
  [
    /\buntil (?:their turn ends|the end of (?:their|your opponent's) (?:next )?turn)\b/g,
    "until your opponent's turn ends",
  ],
  [/\buntil the end of your turn\b/g, "until your turn ends"],
  [/\bbecomes (un)?suspended\b/g, "$1suspends"],
  [/\bwithout paying (?:the|its|their) (?:(?:memory|play|digivolution) )?costs?\b/g, "without paying the cost"],
  [/\bwith the (?:memory|play|digivolution) cost reduced\b/g, "with the cost reduced"],
  [/\bcard with an? use cost of\b/g, "card with a cost of"],
  [/\btrigger ?</g, "<"],
  [/ in play\b/g, ""],
  [
    /\b(?:return|place) the (?:rest|remaining cards) (?:to|at) the (bottom|top) of (?:(?:your|the) )?deck(?: in any order)?/g,
    "return the rest to the $1 of the deck",
  ],
  [/^[ ,]+|[ .]+$/g, ""],
];

export function normalizeSentencePart(template: string): string {
  return sameWordings.reduce((wording, [other, same]) => wording.replace(other, same), template);
}
