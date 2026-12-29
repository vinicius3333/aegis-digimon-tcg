import { useEffect, useState } from "react";
import { communityApi } from "@/community/client";
import { communityTileListing } from "@/community/communityDeckListing";
import type { DeckListing } from "@/game/decks";

const SEARCH_DELAY_MS = 300;

type Params = { enabled: boolean; search: string; through?: string };

export function useCommunityCardLists({ enabled, search, through }: Params) {
  const [query, setQuery] = useState({ search: search.trim(), through, page: 0 });
  const [decks, setDecks] = useState<readonly DeckListing[]>();
  const [hasMore, setHasMore] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [isLoading, setIsLoading] = useState(enabled);

  useEffect(() => {
    const next = search.trim();
    if (through !== query.through) {
      setQuery({ search: next, through, page: 0 });
      return;
    }
    if (next === query.search) {
      return;
    }
    const timer = setTimeout(() => setQuery({ search: next, through, page: 0 }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, through, query.through, query.search]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let isCurrent = true;
    async function load() {
      if (query.page === 0) {
        setDecks(undefined);
        setHasMore(false);
      }
      setIsLoading(true);
      setHasFailed(false);
      try {
        const result = await communityApi.browseCards(query);
        if (!isCurrent) {
          return;
        }
        const loaded = result.decks.map((deck) => ({
          ...communityTileListing(deck),
          mainDeck: [...deck.mainDeck],
          eggDeck: [...deck.eggDeck],
        }));
        const loadedIds = new Set(loaded.map(({ id }) => id));
        setDecks((current = []) =>
          query.page === 0 ? loaded : [...current.filter(({ id }) => !loadedIds.has(id)), ...loaded],
        );
        setHasMore(result.hasMore);
      } catch {
        if (isCurrent) {
          setHasFailed(true);
        }
      }
      if (isCurrent) {
        setIsLoading(false);
      }
    }
    void load();
    return () => {
      isCurrent = false;
    };
  }, [enabled, query]);

  return {
    decks,
    hasMore,
    hasFailed,
    isLoading,
    loadMore: () => setQuery(({ page, ...current }) => ({ ...current, page: page + 1 })),
    retry: () => setQuery((current) => ({ ...current })),
  };
}
