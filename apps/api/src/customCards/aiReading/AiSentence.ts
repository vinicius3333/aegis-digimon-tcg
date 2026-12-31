import type { SuggestedClause } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";

export type AiSentence = Pick<SuggestedClause, "section" | "text">;
