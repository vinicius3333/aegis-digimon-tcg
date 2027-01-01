import type { WordingRewrite } from "#api/customCards/suggestion/printed/WordingRewrite";

export const eventWordings: readonly WordingRewrite[] = [
  [/\b(?:neither player's|no) (digimon|tamers?) can (?=(?:be|attack|block|suspend|unsuspend)\b)/gi, "all $1 can't "],
  [
    /\b(when(?:ever)?) (you move|your opponent moves) (?:an?|1|one of (?:your|their)) ([^,.]+?) from (?:the|their|your) breeding area(?: to (?:the|their|your) battle area)?(?=,)/gi,
    (_text, when = "", mover = "", cards = "") =>
      `${when} one of ${mover.startsWith("you ") ? "your" : "your opponent's"} ${cards} moves from the breeding area`,
  ],
  [
    /(?<=\bwhen (?:your|any of your) [^.]*\b(?:are played|are played or digivolve|digivolve|get linked),[^.]*\bby [^.]*,[^.]*)\b(?:1|one) of them (?=(?:gains?|gets?|may)\b)/gi,
    "it ",
  ],
];
