export const LeagueShelf = {
  WEEKLY: { name: "WEEKLY", value: "weekly" },
  SEALED: { name: "SEALED", value: "sealed" },
} as const;

export type LeagueShelf = (typeof LeagueShelf)[keyof typeof LeagueShelf]["value"];
