import type { CustomCardFacts } from "@aegis/shared/customCards/CustomCardFacts";
import type { CustomScriptProblem } from "@aegis/shared/customCards/script/CustomScriptProblem";

export type PastedCard = {
  key: string;
  facts: Partial<CustomCardFacts>;
  completeFacts?: CustomCardFacts;
  missingFields: (keyof CustomCardFacts)[];
  unplacedLines: string[];
  refusedPaths?: string[];
  script?: string;
  scriptProblems?: CustomScriptProblem[];
};
