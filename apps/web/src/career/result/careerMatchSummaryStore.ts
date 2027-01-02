import type { CareerMatchSummary } from "@/career/result/CareerMatchSummary";
import { createMatchSessionItem } from "@/net/createMatchSessionItem";

const savedSummary = createMatchSessionItem("aegis:careerMatchSummary");

export const careerMatchSummaryStore = {
  save(summary: CareerMatchSummary): void {
    savedSummary.write(JSON.stringify(summary));
  },
  read(matchId: string): CareerMatchSummary | undefined {
    try {
      const summary = JSON.parse(savedSummary.read() ?? "null") as CareerMatchSummary | null;
      return summary?.matchId === matchId ? summary : undefined;
    } catch {
      return undefined;
    }
  },
};
