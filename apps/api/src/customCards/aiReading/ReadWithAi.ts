import type { AiSentence } from "#api/customCards/aiReading/AiSentence";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";

export type ReadWithAi = (sentence: AiSentence) => Promise<ScriptPiece | undefined>;
