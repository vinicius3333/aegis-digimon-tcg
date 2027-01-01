import type { CustomScriptProblem } from "@aegis/shared/customCards/script/CustomScriptProblem";
import type { PastedCard } from "@/customCards/lab/workspace/PastedCard";

export type PastedCards = {
  cards: PastedCard[];
  unreadLines: string[];
  remainingTexts: string[];
  jsonProblem?: CustomScriptProblem;
};
