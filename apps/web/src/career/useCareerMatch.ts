import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { useCallback, useState } from "react";
import type { CareerMatch } from "@/career/CareerMatch";
import { createCareerDeckListing } from "@/career/createCareerDeckListing";
import { createMatchSessionItem } from "@/net/createMatchSessionItem";
import { loadReconnectSession } from "@/net/reconnectSession";

const savedMatch = createMatchSessionItem("aegis:careerMatch");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCardList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((id) => typeof id === "string" && id.length > 0);
}

function parseCareerMatch(value: unknown): CareerMatch | undefined {
  if (!isRecord(value) || typeof value.deckId !== "string" || !value.deckId) {
    return undefined;
  }
  const { deckId, foeId, leagueGame, isFriendGame } = value;
  if (isFriendGame === true) {
    return foeId === undefined && leagueGame === undefined ? { deckId, isFriendGame } : undefined;
  }
  if (leagueGame === undefined) {
    const rival = findCareerFoe(foeId);
    return rival ? { deckId, foeId: rival.foe.id } : undefined;
  }
  const band = CareerLeagueBand.STANDARD.value;
  if (
    foeId !== undefined ||
    !isRecord(leagueGame) ||
    leagueGame.band !== band ||
    typeof leagueGame.isPractice !== "boolean"
  ) {
    return undefined;
  }
  const { deck, isPractice } = leagueGame;
  if (
    !isRecord(deck) ||
    deck.id !== deckId ||
    typeof deck.name !== "string" ||
    !isCardList(deck.mainDeck) ||
    !isCardList(deck.eggDeck)
  ) {
    return undefined;
  }
  const listing = createCareerDeckListing({
    deck: { id: deckId, name: deck.name, mainDeck: deck.mainDeck, eggDeck: deck.eggDeck },
    format: band,
  });
  return { deckId, leagueGame: { band, isPractice, deck: listing } };
}

function readCareerMatch(): CareerMatch | undefined {
  const stored = savedMatch.read();
  if (!stored || !loadReconnectSession()) {
    return undefined;
  }
  try {
    return parseCareerMatch(JSON.parse(stored));
  } catch {
    return undefined;
  }
}

export function useCareerMatch(): [CareerMatch | undefined, (match: CareerMatch | undefined) => void] {
  const [match, setMatch] = useState(readCareerMatch);

  const changeMatch = useCallback((next: CareerMatch | undefined) => {
    setMatch(next);
    savedMatch.write(next && JSON.stringify(next));
  }, []);

  return [match, changeMatch];
}
