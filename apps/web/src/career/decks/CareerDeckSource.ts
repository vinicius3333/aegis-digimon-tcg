export const CareerDeckSource = {
  ACCOUNT: { name: "ACCOUNT", value: "from-account", titleKey: "career.decks.fromAccount" },
  COMMUNITY: { name: "COMMUNITY", value: "from-community", titleKey: "community.title" },
  FAMOUS: { name: "FAMOUS", value: "from-famous", titleKey: "lobby.famousDecks" },
} as const;

export type CareerDeckSource = (typeof CareerDeckSource)[keyof typeof CareerDeckSource]["value"];
