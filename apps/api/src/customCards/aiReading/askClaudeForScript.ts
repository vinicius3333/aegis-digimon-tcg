import Anthropic from "@anthropic-ai/sdk";
import { aiReadingLimits } from "#api/customCards/aiReading/aiReadingLimits";
import { AI_READING_MODEL } from "#api/customCards/aiReading/aiReadingModel";
import type { AiSentence } from "#api/customCards/aiReading/AiSentence";
import { checkAiAnswer } from "#api/customCards/aiReading/checkAiAnswer";
import type { AiInstructions } from "#api/customCards/aiReading/createAiInstructions";
import { findClosestExamples } from "#api/customCards/aiReading/findClosestExamples";
import { formatAiExamples } from "#api/customCards/aiReading/formatAiExamples";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";

type Params = { apiKey: string; instructions: AiInstructions; index: SuggestionIndex; sentence: AiSentence };

export async function askClaudeForScript({ apiKey, instructions, index, sentence }: Params): Promise<string | null> {
  const client = new Anthropic({
    apiKey,
    timeout: aiReadingLimits.requestTimeoutMs,
    maxRetries: aiReadingLimits.requestRetriesMax,
  });
  const { section, text } = sentence;
  const examples = formatAiExamples(await findClosestExamples({ index, section, text }));
  const messages: Anthropic.MessageParam[] = [
    {
      role: "user",
      content: `Closest official sentences and their scripts:\n\n${examples}\n\nSection: ${section}\nSentence: ${text}`,
    },
  ];
  for (let attempt = 1; attempt <= aiReadingLimits.attemptsMax; attempt += 1) {
    const response = await client.messages.create({
      model: AI_READING_MODEL,
      max_tokens: aiReadingLimits.answerTokensMax,
      output_config: { effort: "medium" },
      system: [
        {
          type: "text",
          text: `${instructions.rules}\n\n${instructions.examples}`,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages,
    });
    if (response.stop_reason !== "end_turn") {
      return null;
    }
    const answer = response.content.map((block) => (block.type === "text" ? block.text : "")).join("");
    const checked = checkAiAnswer({ answer, section });
    if ("script" in checked) {
      return checked.script;
    }
    const problems = JSON.stringify(checked.problems).slice(0, aiReadingLimits.problemsMaxLength);
    messages.push(
      { role: "assistant", content: response.content },
      {
        role: "user",
        content: `The validator rejected the script: ${problems}\nSend a corrected JSON object, or "unsupported".`,
      },
    );
  }
  return null;
}
