import type { LogEntry, LogList } from "@/game/log/LogEntry";

export interface ReplayDecisionLogEntry extends LogEntry {
  playerName: string;
  question: string;
  choices: LogList;
  fullEffect?: string;
  notChosen: LogList["items"];
}
