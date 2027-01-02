import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { findPerk } from "@aegis/shared/roguelike/findPerk";
import { useCallback, useState } from "react";
import type { CareerMatch } from "@/career/CareerMatch";
import { createMatchSessionItem } from "@/net/createMatchSessionItem";

const savedMatch = createMatchSessionItem("aegis:careerMatch");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseCareerMatch(value: unknown): CareerMatch | undefined {
  if (!isRecord(value) || typeof value.deckId !== "string" || !value.deckId) {
    return undefined;
  }
  const { deckId, foeId, dailyAnomaly, isFriendGame, friendName, isRoguelike } = value;
  if (isFriendGame === true) {
    return { deckId, isFriendGame, ...(typeof friendName === "string" ? { friendName } : {}) };
  }
  if (isRoguelike === true) {
    return { deckId, isRoguelike };
  }
  const rival = findCareerFoe(foeId);
  return rival
    ? {
        deckId,
        foeId: rival.foe.id,
        dailyAnomaly: typeof dailyAnomaly === "string" ? findPerk(dailyAnomaly)?.value : undefined,
      }
    : undefined;
}

function readCareerMatch(): CareerMatch | undefined {
  const stored = savedMatch.read();
  if (!stored) {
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
