export const CareerMusicTheme = {
  SCREENS: { name: "SCREENS", value: "screens", track: "boleroPiano", allowsPick: false },
  BATTLE: { name: "BATTLE", value: "battle", track: "bolero", allowsPick: true },
  BOSS: { name: "BOSS", value: "boss", track: "boleroOrchestra", allowsPick: true },
} as const;

export type CareerMusicTheme = (typeof CareerMusicTheme)[keyof typeof CareerMusicTheme]["value"];
