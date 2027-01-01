const sameWordings: readonly (readonly [RegExp, string])[] = [
  [/>\./g, ">"],
  [/ ?(\{[^{}]*\}) ?/g, " $1 "],
  [/\ban \{/g, "a {"],
  [/\b(?:in|from) (?:your|the) (hand|trash)\b/g, "from $1"],
  [/\bto (?:your|the|their|its owner's|their owners?'s?) hands?\b/g, "to hand"],
  [/\bof (?:their|its owner's|their owners?'s?) decks?\b/g, "of the deck"],
  [
    /\buntil (?:their turn ends|(?:the )?end of (?:their|your opponent'?s) (?:next )?turn)\b/g,
    "until your opponent's turn ends",
  ],
  [/\buntil the end of your turn\b/g, "until your turn ends"],
  [/\bin it's\b/g, "in its"],
  [/\bbecomes (un)?suspended\b/g, "$1suspends"],
  [/\bwithout paying (?:the|its|their) (?:(?:memory|play|digivolution) )?costs?\b/g, "without paying the cost"],
  [/\bwith the (?:memory|play|use|digivolution) cost reduced\b/g, "with the cost reduced"],
  [/\bcard with an? use cost of\b/g, "card with a cost of"],
  [/\btrigger ?</g, "<"],
  [/\bdo(?:es)?n't unsuspend\b/g, "can't unsuspend"],
  [/\b(?:reduce|reduces) the (?:memory |play )?cost of the digivolution\b/g, "reduce the digivolution cost"],
  [/ in play\b/g, ""],
  [/\band\/or trash\b/g, "or trash"],
  [/\b(your|your opponent's|their) deck's top (# )?(cards?)\b/g, "the top $2$3 of $1 deck"],
  [/\bsuspended among them\b/g, "among them suspended"],
  [/\b(it|they|that digimon) (?:also|further) (gains?|gets?)\b/g, "$1 $2"],
  [
    /\b(?:return|place) the (?:rest|remaining cards) (?:to|at|on)(?: the)? (bottom or top|top or bottom|bottom|top) of (?:(?:your|the) )?deck(?: in any order)?/g,
    "return the rest to the $1 of the deck",
  ],
  [/<de-digivolve#>/g, "<de-digivolve #>"],
  [/^[ ,]+|[ .]+$/g, ""],
];

export function normalizeSentencePart(template: string): string {
  return sameWordings.reduce((wording, [other, same]) => wording.replace(other, same), template);
}
