import { useCallback, useState } from "react";
import type { CareerMatch } from "@/career/CareerMatch";
import { loadReconnectSession } from "@/net/reconnectSession";

const storageKey = "aegis:careerMatch";

function readCareerMatch(): CareerMatch | undefined {
  const stored = sessionStorage.getItem(storageKey);
  return stored && loadReconnectSession() ? (JSON.parse(stored) as CareerMatch) : undefined;
}

export function useCareerMatch(): [CareerMatch | undefined, (match: CareerMatch | undefined) => void] {
  const [match, setMatch] = useState(readCareerMatch);

  const changeMatch = useCallback((next: CareerMatch | undefined) => {
    if (next) {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } else {
      sessionStorage.removeItem(storageKey);
    }
    setMatch(next);
  }, []);

  return [match, changeMatch];
}
