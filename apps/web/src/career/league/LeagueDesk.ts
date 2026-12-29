export const LeagueDesk = {
  BOOSTERS: { name: "BOOSTERS", value: "boosters" },
  STANDINGS: { name: "STANDINGS", value: "standings" },
} as const;

export type LeagueDesk = (typeof LeagueDesk)[keyof typeof LeagueDesk]["value"];
