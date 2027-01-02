import type { CommunityDeck, CommunityDeckSummary } from "#shared/decks/community";

type CommunityDeckCards = CommunityDeckSummary & Pick<CommunityDeck, "mainDeck" | "eggDeck">;

export type CommunityDeckCardsPage = { decks: CommunityDeckCards[]; hasMore: boolean };
