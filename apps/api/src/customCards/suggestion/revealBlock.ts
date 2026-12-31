const deck = String.raw`(?:(?:your|the) )?deck(?: in any order)?`;
const rest = String.raw`(?:the (?:rest|remaining(?: cards)?|revealed cards|cards)|(?:those|these) cards|them|it)`;

export const revealBlock = {
  ends: String.raw`(?:trash (?:the )?(?:rest|remaining cards|revealed cards)|trash it|(?:return|place) ${rest} (?:to|at|on) (?:either )?(?:the )?(?:top or (?:the )?bottom|bottom or (?:the )?top|top|bottom) of ${deck}|add the (?:rest|remaining cards?) to (?:(?:your|the) )?hand)`,
  shuffled: String.raw`(?:then,? ?)?shuffle your security stack`,
} as const;
