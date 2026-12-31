import { createAiInstructions, type AiInstructions } from "#api/customCards/aiReading/createAiInstructions";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";

let instructions: AiInstructions | undefined;

export async function getAiInstructions(): Promise<AiInstructions> {
  const index = await getSuggestionIndex();
  instructions ??= createAiInstructions(index);
  return instructions;
}
