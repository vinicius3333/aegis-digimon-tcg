export const ComparedCard = {
  SOURCE: { name: "This Digimon", value: "thisDigimon" },
  CHOSEN: { name: "Chosen Digimon", value: "chosenDigimon" },
  PLAYED: { name: "Played Digimon", value: "playedDigimon" },
  TRASHED: { name: "Trashed Card", value: "trashedCard" },
  MOVED: { name: "Returned or Placed Card", value: "movedCard" },
} as const;

export type ComparedCard = (typeof ComparedCard)[keyof typeof ComparedCard]["value"];
