export const LeagueDeckSource = {
  JOURNEY: { name: "JOURNEY", value: "journey", label: "career.tab.journey" },
  ACCOUNT: { name: "ACCOUNT", value: "account", label: "career.decks.fromAccount" },
  STARTER: { name: "STARTER", value: "starter", label: "career.service.starters" },
} as const;

export type LeagueDeckSource = (typeof LeagueDeckSource)[keyof typeof LeagueDeckSource]["value"];
